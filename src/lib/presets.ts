import type { Selection } from "./types";

/**
 * The markets the admin can pick from on "Post mkeka". Shared by the slip
 * builder (dropdown) and the odds lookup (which returns odds per key).
 */
export const PRESETS: { key: string; sel: Selection }[] = [
  { key: "1x2:home", sel: { market: "1x2", outcome: "home" } },
  { key: "1x2:draw", sel: { market: "1x2", outcome: "draw" } },
  { key: "1x2:away", sel: { market: "1x2", outcome: "away" } },
  { key: "dc:1X", sel: { market: "dc", outcome: "1X" } },
  { key: "dc:X2", sel: { market: "dc", outcome: "X2" } },
  { key: "dc:12", sel: { market: "dc", outcome: "12" } },
  ...[0.5, 1.5, 2.5, 3.5].map((line) => ({ key: `ou:over:${line}`, sel: { market: "ou", side: "over", line } as Selection })),
  ...[1.5, 2.5, 3.5].map((line) => ({ key: `ou:under:${line}`, sel: { market: "ou", side: "under", line } as Selection })),
  { key: "btts:yes", sel: { market: "btts", outcome: "yes" } },
  { key: "btts:no", sel: { market: "btts", outcome: "no" } },
  { key: "dnb:home", sel: { market: "dnb", outcome: "home" } },
  { key: "dnb:away", sel: { market: "dnb", outcome: "away" } },
  ...(["home", "away"] as const).flatMap((team) =>
    [0.5, 1.5].map((line) => ({ key: `team_ou:${team}:${line}`, sel: { market: "team_ou", team, side: "over", line } as Selection })),
  ),
];

/** Odds for one fixture, keyed by preset key. Missing key = bookmaker has no price. */
export type OddsBook = { bookmaker: string; odds: Record<string, number> };
