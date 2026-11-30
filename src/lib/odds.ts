import "server-only";
import type { OddsBook } from "./presets";
import { mapBets, mergeBookmakers, type ApiBet, type ApiOdds } from "./oddsMap";

/**
 * Pre-match odds from API-Football (`/odds?fixture=`). One request per match,
 * made only when the admin adds that match to a slip, then cached 30 minutes.
 * We prefer one bookmaker (ODDS_BOOKMAKER_ID, default 8 = Bet365) so prices
 * are consistent day to day; if it has no price for a market we fall back to
 * the next bookmaker that does. Small leagues (e.g. NBC Premier League) often
 * have no odds at all: then `null` is returned and the admin types them in.
 */

const BASE = "https://v3.football.api-sports.io";
const KEY = process.env.API_FOOTBALL_KEY;
const PREFERRED = Number(process.env.ODDS_BOOKMAKER_ID || 8);

const g = globalThis as unknown as { __pfOddsCache?: Map<number, { at: number; data: OddsBook | null }> };
const cache = (g.__pfOddsCache ??= new Map());

export async function oddsForFixture(fixtureId: number): Promise<OddsBook | null> {
  const hit = cache.get(fixtureId);
  if (hit && Date.now() - hit.at < 30 * 60_000) return hit.data;

  let data: OddsBook | null;
  if (!KEY) {
    data = sampleOdds(fixtureId);
  } else {
    const url = new URL(`${BASE}/odds`);
    url.searchParams.set("fixture", String(fixtureId));
    const res = await fetch(url, { headers: { "x-apisports-key": KEY }, cache: "no-store" });
    if (!res.ok) throw new Error(`API-Football ${res.status}`);
    const body = (await res.json()) as { response?: ApiOdds[]; errors?: unknown };
    if (body.errors && Object.keys(body.errors as object).length) {
      throw new Error(`API-Football: ${JSON.stringify(body.errors)}`);
    }
    data = mergeBookmakers(body.response?.[0]?.bookmakers ?? [], PREFERRED);
  }
  cache.set(fixtureId, { at: Date.now(), data });
  return data;
}

/** Demo mode: plausible made-up prices so the screen can be tried without a key. */
function sampleOdds(id: number): OddsBook {
  const r = (n: number) => 1 + ((id * n) % 97) / 40; // 1.00 – 3.43
  const bets: ApiBet[] = [
    { id: 1, name: "Match Winner", values: [{ value: "Home", odd: (r(3) + 0.3).toFixed(2) }, { value: "Draw", odd: (r(5) + 1.8).toFixed(2) }, { value: "Away", odd: (r(7) + 0.6).toFixed(2) }] },
    { id: 12, name: "Double Chance", values: [{ value: "Home/Draw", odd: (1.1 + r(11) / 5).toFixed(2) }, { value: "Draw/Away", odd: (1.2 + r(13) / 4).toFixed(2) }, { value: "Home/Away", odd: (1.15 + r(17) / 6).toFixed(2) }] },
    { id: 5, name: "Goals Over/Under", values: [
      { value: "Over 0.5", odd: "1.07" }, { value: "Over 1.5", odd: "1.33" }, { value: "Over 2.5", odd: (1.6 + r(19) / 5).toFixed(2) }, { value: "Over 3.5", odd: "3.10" },
      { value: "Under 1.5", odd: "3.40" }, { value: "Under 2.5", odd: (1.7 + r(23) / 5).toFixed(2) }, { value: "Under 3.5", odd: "1.36" },
    ] },
    { id: 8, name: "Both Teams Score", values: [{ value: "Yes", odd: (1.6 + r(29) / 6).toFixed(2) }, { value: "No", odd: (1.7 + r(31) / 6).toFixed(2) }] },
  ];
  return { bookmaker: "Mfano (demo)", odds: mapBets(bets) };
}
