import "server-only";
import type { Slip, SlipStatus } from "./types";
import { totalOdds } from "./settle";

/**
 * VIP access is decided HERE, on the server. A locked VIP slip is turned into
 * a teaser before it reaches any page, so team names and picks are never sent
 * to a non-paying browser (hiding them with CSS would leak them).
 *
 * Once a VIP slip is settled it becomes public: the full record is what
 * convinces people to buy, so history is free and only today's picks are paid.
 */
export type VipTeaser = {
  kind: "teaser";
  legs: number;
  totalOdds: number;
  rows: { league: string; kickoffAt: string }[];
};
export type VipView = { kind: "full"; slip: Slip } | VipTeaser;

export function vipView(slip: Slip, entitled: boolean): VipView {
  if (entitled || slip.status !== "pending") return { kind: "full", slip };
  return {
    kind: "teaser",
    legs: slip.picks.length,
    totalOdds: totalOdds(slip.picks),
    rows: slip.picks.map((p) => ({ league: p.league, kickoffAt: p.kickoffAt })),
  };
}

export type Record30 = { won: number; lost: number; void: number; total: number; days: { date: string; status: SlipStatus }[] };

export function record(slips: Slip[]): Record30 {
  const settled = slips.filter((s) => s.status !== "pending").sort((a, b) => a.date.localeCompare(b.date));
  return {
    won: settled.filter((s) => s.status === "won").length,
    lost: settled.filter((s) => s.status === "lost").length,
    void: settled.filter((s) => s.status === "void").length,
    total: settled.length,
    days: settled.map((s) => ({ date: s.date, status: s.status })),
  };
}

/** Win rate of settled slips, voids excluded. */
export function winRate(r: Record30): number {
  const decided = r.won + r.lost;
  return decided ? Math.round((r.won / decided) * 100) : 0;
}
