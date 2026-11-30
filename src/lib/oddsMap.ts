import type { OddsBook } from "./presets";

/** Pure mapping from API-Football odds to our preset keys (no network, testable). */

export type ApiBet = { id: number; name: string; values: { value: string | number; odd: string }[] };
export type ApiBookmaker = { id: number; name: string; bets: ApiBet[] };
export type ApiOdds = { bookmakers: ApiBookmaker[] };

// API-Football bet ids (stable across their v3 API).
const BET = { matchWinner: 1, homeAway: 2, overUnder: 5, btts: 8, doubleChance: 12, homeTotal: 16, awayTotal: 17 } as const;

/** Turn one bookmaker's bets into our preset keys. */
export function mapBets(bets: ApiBet[]): Record<string, number> {
  const out: Record<string, number> = {};
  const put = (key: string, odd: string) => {
    const n = Number(odd);
    if (n > 1 && n < 100) out[key] = Math.round(n * 100) / 100;
  };
  for (const bet of bets) {
    for (const { value, odd } of bet.values) {
      const v = String(value).trim();
      switch (bet.id) {
        case BET.matchWinner:
          if (v === "Home") put("1x2:home", odd);
          else if (v === "Draw") put("1x2:draw", odd);
          else if (v === "Away") put("1x2:away", odd);
          break;
        case BET.doubleChance:
          if (v === "Home/Draw") put("dc:1X", odd);
          else if (v === "Draw/Away") put("dc:X2", odd);
          else if (v === "Home/Away") put("dc:12", odd);
          break;
        case BET.homeAway: // "Home/Away" = Draw No Bet
          if (v === "Home") put("dnb:home", odd);
          else if (v === "Away") put("dnb:away", odd);
          break;
        case BET.btts:
          if (v === "Yes") put("btts:yes", odd);
          else if (v === "No") put("btts:no", odd);
          break;
        case BET.overUnder:
        case BET.homeTotal:
        case BET.awayTotal: {
          const m = /^(Over|Under)\s+(\d+(?:\.\d+)?)$/i.exec(v);
          if (!m) break;
          const side = m[1].toLowerCase();
          const line = Number(m[2]);
          if (bet.id === BET.overUnder) put(`ou:${side}:${line}`, odd);
          else if (side === "over") put(`team_ou:${bet.id === BET.homeTotal ? "home" : "away"}:${line}`, odd);
          break;
        }
      }
    }
  }
  return out;
}

/** Preferred bookmaker first; fill gaps from the others. */
export function mergeBookmakers(books: ApiBookmaker[], preferred: number): OddsBook | null {
  if (!books.length) return null;
  const sorted = [...books].sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred));
  const odds: Record<string, number> = {};
  for (const b of sorted) {
    for (const [k, v] of Object.entries(mapBets(b.bets))) if (!(k in odds)) odds[k] = v;
  }
  return Object.keys(odds).length ? { bookmaker: sorted[0].name, odds } : null;
}
