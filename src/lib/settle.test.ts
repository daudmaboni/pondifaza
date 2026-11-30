import { describe, expect, it } from "vitest";
import { decideFixture, settleSelection, slipStatus, totalOdds } from "./settle";
import type { Pick, PickState } from "./types";

describe("settleSelection", () => {
  it("1X2", () => {
    expect(settleSelection({ market: "1x2", outcome: "home" }, 2, 0)).toBe("won");
    expect(settleSelection({ market: "1x2", outcome: "home" }, 1, 1)).toBe("lost");
    expect(settleSelection({ market: "1x2", outcome: "draw" }, 1, 1)).toBe("won");
    expect(settleSelection({ market: "1x2", outcome: "away" }, 0, 3)).toBe("won");
  });

  it("double chance", () => {
    expect(settleSelection({ market: "dc", outcome: "1X" }, 1, 1)).toBe("won");
    expect(settleSelection({ market: "dc", outcome: "1X" }, 0, 1)).toBe("lost");
    expect(settleSelection({ market: "dc", outcome: "12" }, 0, 0)).toBe("lost");
    expect(settleSelection({ market: "dc", outcome: "X2" }, 0, 2)).toBe("won");
  });

  it("over/under", () => {
    expect(settleSelection({ market: "ou", side: "over", line: 1.5 }, 1, 1)).toBe("won");
    expect(settleSelection({ market: "ou", side: "over", line: 2.5 }, 1, 1)).toBe("lost");
    expect(settleSelection({ market: "ou", side: "under", line: 2.5 }, 1, 1)).toBe("won");
    expect(() => settleSelection({ market: "ou", side: "over", line: 2 }, 1, 1)).toThrow();
  });

  it("both teams to score", () => {
    expect(settleSelection({ market: "btts", outcome: "yes" }, 2, 1)).toBe("won");
    expect(settleSelection({ market: "btts", outcome: "yes" }, 2, 0)).toBe("lost");
    expect(settleSelection({ market: "btts", outcome: "no" }, 0, 0)).toBe("won");
  });

  it("draw no bet voids on a draw", () => {
    expect(settleSelection({ market: "dnb", outcome: "home" }, 1, 1)).toBe("void");
    expect(settleSelection({ market: "dnb", outcome: "home" }, 2, 1)).toBe("won");
    expect(settleSelection({ market: "dnb", outcome: "away" }, 2, 1)).toBe("lost");
  });

  it("team goals", () => {
    expect(settleSelection({ market: "team_ou", team: "home", side: "over", line: 0.5 }, 1, 0)).toBe("won");
    expect(settleSelection({ market: "team_ou", team: "away", side: "over", line: 0.5 }, 1, 0)).toBe("lost");
  });
});

const pick = (state: PickState, odds = 1.5): Pick => ({
  id: Math.random().toString(), slipId: "s", fixtureId: 1, league: "L", home: "A", away: "B",
  kickoffAt: new Date().toISOString(), selection: { market: "1x2", outcome: "home" },
  odds, state, homeGoals: null, awayGoals: null, reviewReason: null, settledAt: null,
});

describe("slipStatus", () => {
  it("one lost pick loses the slip even while others are pending", () => {
    expect(slipStatus([pick("won"), pick("lost"), pick("pending")])).toBe("lost");
  });
  it("pending while any pick is open", () => {
    expect(slipStatus([pick("won"), pick("pending")])).toBe("pending");
  });
  it("won with voids dropped", () => {
    expect(slipStatus([pick("won"), pick("void")])).toBe("won");
  });
  it("all void", () => {
    expect(slipStatus([pick("void"), pick("void")])).toBe("void");
  });
});

describe("totalOdds", () => {
  it("multiplies, ignoring void picks", () => {
    expect(totalOdds([pick("won", 1.45), pick("won", 1.3), pick("void", 1.7)])).toBe(1.89);
  });
});

describe("decideFixture", () => {
  const ko = new Date(Date.now() - 2 * 3_600_000).toISOString();
  it("settles finished matches with a score", () => {
    expect(decideFixture("FT", 2, 1, ko)).toEqual({ kind: "settle", home: 2, away: 1 });
    expect(decideFixture("AET", 1, 1, ko)).toEqual({ kind: "settle", home: 1, away: 1 });
  });
  it("never settles without a score", () => {
    expect(decideFixture("FT", null, null, ko).kind).toBe("review");
  });
  it("sends postponed and abandoned matches to review", () => {
    expect(decideFixture("PST", null, null, ko).kind).toBe("review");
    expect(decideFixture("ABD", 1, 0, ko).kind).toBe("review");
  });
  it("waits while the match is on", () => {
    expect(decideFixture("2H", 1, 0, ko).kind).toBe("wait");
  });
  it("flags a match still unfinished long after kickoff", () => {
    const old = new Date(Date.now() - 6 * 3_600_000).toISOString();
    expect(decideFixture("2H", 1, 0, old).kind).toBe("review");
  });
});
