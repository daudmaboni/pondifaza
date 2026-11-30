import type { Pick, PickState, Selection, SlipStatus } from "./types";

/**
 * Pure settlement rules. No database, no network: easy to test and to trust.
 * Every market is settled on the 90-minute score (stoppage time included,
 * extra time and penalties excluded), which is how bookmakers settle them.
 */

export type Settled = Exclude<PickState, "pending">;

export function settleSelection(s: Selection, home: number, away: number): Settled {
  const total = home + away;
  const result = home > away ? "home" : home < away ? "away" : "draw";

  switch (s.market) {
    case "1x2":
      return s.outcome === result ? "won" : "lost";
    case "dc": {
      const covers = { "1X": ["home", "draw"], X2: ["draw", "away"], "12": ["home", "away"] }[s.outcome];
      return covers.includes(result) ? "won" : "lost";
    }
    case "ou":
      return overUnder(s.side, s.line, total);
    case "btts": {
      const both = home > 0 && away > 0;
      return (s.outcome === "yes") === both ? "won" : "lost";
    }
    case "dnb":
      if (result === "draw") return "void"; // stake back
      return s.outcome === result ? "won" : "lost";
    case "team_ou":
      return overUnder(s.side, s.line, s.team === "home" ? home : away);
  }
}

function overUnder(side: "over" | "under", line: number, goals: number): Settled {
  // Only half-goal lines (0.5, 1.5 …) are allowed when posting, so there is no push.
  assertHalfLine(line);
  if (side === "over") return goals > line ? "won" : "lost";
  return goals < line ? "won" : "lost";
}

export function assertHalfLine(line: number) {
  if (!(line > 0 && line < 10 && Math.abs((line % 1) - 0.5) < 1e-9)) {
    throw new Error(`Line ${line} must be a half-goal line like 1.5 or 2.5`);
  }
}

/**
 * A slip wins only when every pick that counts has won.
 * - any lost pick      → lost (even if others are still pending: it can't win anymore)
 * - any pending pick   → pending
 * - all picks void     → void
 * - otherwise          → won (void picks are dropped and the odds recalculated)
 */
export function slipStatus(picks: Pick[]): SlipStatus {
  if (picks.some((p) => p.state === "lost")) return "lost";
  if (picks.some((p) => p.state === "pending")) return "pending";
  if (picks.every((p) => p.state === "void")) return "void";
  return "won";
}

/** Total odds of the picks that still count (void picks become 1.00). */
export function totalOdds(picks: Pick[]): number {
  const product = picks
    .filter((p) => p.state !== "void")
    .reduce((acc, p) => acc * p.odds, 1);
  return Math.round(product * 100) / 100;
}

/** API-Football short statuses. */
export const FINISHED = new Set(["FT", "AET", "PEN"]);
export const NEEDS_REVIEW: Record<string, string> = {
  PST: "Mechi imeahirishwa",
  CANC: "Mechi imefutwa",
  ABD: "Mechi imesitishwa",
  AWD: "Ushindi wa mezani (technical)",
  WO: "Walkover",
  SUSP: "Mechi imesimamishwa",
  INT: "Mechi imekatizwa",
};

export type FixtureDecision =
  | { kind: "settle"; home: number; away: number }
  | { kind: "review"; reason: string }
  | { kind: "wait" };

/**
 * What to do with a fixture's latest data. We only settle from a finished
 * status AND a present 90-minute score; anything unusual goes to a human.
 */
export function decideFixture(
  status: string,
  home: number | null,
  away: number | null,
  kickoffAt: string,
  now: Date = new Date(),
): FixtureDecision {
  if (FINISHED.has(status)) {
    if (home == null || away == null) return { kind: "review", reason: "Matokeo hayapo kwenye API" };
    return { kind: "settle", home, away };
  }
  if (NEEDS_REVIEW[status]) return { kind: "review", reason: NEEDS_REVIEW[status] };
  // Still not finished 4 hours after kickoff: something is off, ask a human.
  const hours = (now.getTime() - new Date(kickoffAt).getTime()) / 3_600_000;
  if (hours > 4) return { kind: "review", reason: `Bado haijaisha (status ${status}) saa 4 baada ya kuanza` };
  return { kind: "wait" };
}
