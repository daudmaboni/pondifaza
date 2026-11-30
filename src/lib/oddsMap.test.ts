import { describe, expect, it } from "vitest";
import { mapBets, mergeBookmakers } from "./oddsMap";

describe("mapBets", () => {
  it("maps API-Football markets to preset keys", () => {
    const m = mapBets([
      { id: 1, name: "Match Winner", values: [{ value: "Home", odd: "1.85" }, { value: "Draw", odd: "3.40" }, { value: "Away", odd: "4.20" }] },
      { id: 12, name: "Double Chance", values: [{ value: "Home/Draw", odd: "1.22" }, { value: "Draw/Away", odd: "1.90" }, { value: "Home/Away", odd: "1.30" }] },
      { id: 5, name: "Goals Over/Under", values: [{ value: "Over 2.5", odd: "1.75" }, { value: "Under 2.5", odd: "2.05" }, { value: "Over 2.25", odd: "1.6" }] },
      { id: 8, name: "Both Teams Score", values: [{ value: "Yes", odd: "1.70" }] },
      { id: 2, name: "Home/Away", values: [{ value: "Away", odd: "3.1" }] },
      { id: 16, name: "Total - Home", values: [{ value: "Over 1.5", odd: "2.2" }, { value: "Under 1.5", odd: "1.6" }] },
      { id: 17, name: "Total - Away", values: [{ value: "Over 0.5", odd: "1.4" }] },
    ]);
    expect(m).toEqual({
      "1x2:home": 1.85, "1x2:draw": 3.4, "1x2:away": 4.2,
      "dc:1X": 1.22, "dc:X2": 1.9, "dc:12": 1.3,
      "ou:over:2.5": 1.75, "ou:under:2.5": 2.05, "ou:over:2.25": 1.6,
      "btts:yes": 1.7, "dnb:away": 3.1, "team_ou:home:1.5": 2.2, "team_ou:away:0.5": 1.4,
    });
  });
  it("ignores junk prices", () => {
    expect(mapBets([{ id: 1, name: "x", values: [{ value: "Home", odd: "1" }, { value: "Away", odd: "abc" }] }])).toEqual({});
  });
});

describe("mergeBookmakers", () => {
  const a = { id: 6, name: "Bwin", bets: [{ id: 1, name: "", values: [{ value: "Home", odd: "1.9" }, { value: "Draw", odd: "3.3" }] }] };
  const b = { id: 8, name: "Bet365", bets: [{ id: 1, name: "", values: [{ value: "Home", odd: "1.8" }] }] };
  it("prefers the chosen bookmaker and fills gaps from others", () => {
    expect(mergeBookmakers([a, b], 8)).toEqual({ bookmaker: "Bet365", odds: { "1x2:home": 1.8, "1x2:draw": 3.3 } });
  });
  it("returns null when nobody prices the match", () => {
    expect(mergeBookmakers([], 8)).toBeNull();
  });
});
