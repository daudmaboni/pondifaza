import "server-only";
import type { Fixture, LiveScore } from "./types";
import { TIMEZONE } from "./config";

/**
 * API-Football (api-sports.io) client.
 * - Fixtures by date: used by the admin "Post mkeka" search. One request
 *   returns every match worldwide that day, so it is cached for 10 minutes.
 * - Fixtures by id: used by the results engine, 20 ids per request (the API
 *   limit), so only matches we actually picked are fetched.
 * Without API_FOOTBALL_KEY it returns sample data so the app still works.
 */

const BASE = "https://v3.football.api-sports.io";
const KEY = process.env.API_FOOTBALL_KEY;

type ApiFixture = {
  fixture: { id: number; date: string; status: { short: string; elapsed: number | null } };
  league: { name: string; country: string };
  teams: { home: { name: string }; away: { name: string } };
  goals: { home: number | null; away: number | null }; // live/current score
  score: { fulltime: { home: number | null; away: number | null } };
};

function map(f: ApiFixture): Fixture {
  return {
    id: f.fixture.id,
    league: f.league.name,
    country: f.league.country,
    home: f.teams.home.name,
    away: f.teams.away.name,
    kickoffAt: new Date(f.fixture.date).toISOString(),
    status: f.fixture.status.short,
    // score.fulltime is the 90-minute score; extra time and penalties are separate.
    homeGoals: f.score.fulltime.home,
    awayGoals: f.score.fulltime.away,
  };
}

async function call(params: Record<string, string>): Promise<ApiFixture[]> {
  const url = new URL(`${BASE}/fixtures`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("timezone", TIMEZONE);
  const res = await fetch(url, { headers: { "x-apisports-key": KEY! }, cache: "no-store" });
  if (!res.ok) throw new Error(`API-Football ${res.status}`);
  const body = (await res.json()) as { response?: ApiFixture[]; errors?: unknown };
  if (body.errors && Object.keys(body.errors as object).length) {
    throw new Error(`API-Football: ${JSON.stringify(body.errors)}`);
  }
  return body.response ?? [];
}

const g = globalThis as unknown as { __pfFixtureCache?: Map<string, { at: number; data: Fixture[] }> };
const cache = (g.__pfFixtureCache ??= new Map());

export async function fixturesByDate(date: string): Promise<Fixture[]> {
  const hit = cache.get(date);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.data;
  const data = KEY ? (await call({ date })).map(map) : sampleFixtures(date);
  data.sort((a, b) => a.kickoffAt.localeCompare(b.kickoffAt));
  cache.set(date, { at: Date.now(), data });
  return data;
}

export async function fixturesByIds(ids: number[]): Promise<Fixture[]> {
  if (!KEY) return ids.map(sampleResult);
  const out: Fixture[] = [];
  for (let i = 0; i < ids.length; i += 20) {
    out.push(...(await call({ ids: ids.slice(i, i + 20).join("-") })).map(map));
  }
  return out;
}

export const usingSampleFootballData = !KEY;

export type { LiveScore };

const liveCache = (g as unknown as { __pfLive?: Map<number, { at: number; data: LiveScore }> }).__pfLive ??= new Map();
const LIVE_TTL = 45_000;

/**
 * Current score + minute for the given fixtures. Cached 45 s per fixture, so
 * however many people have the slip open, the API sees ~1 call per minute.
 */
export async function liveByIds(ids: number[]): Promise<LiveScore[]> {
  const now = Date.now();
  const fresh = ids.flatMap((id) => {
    const hit = liveCache.get(id);
    return hit && now - hit.at < LIVE_TTL ? [hit.data] : [];
  });
  const missing = ids.filter((id) => !fresh.some((f) => f.id === id));
  if (!missing.length) return fresh;

  let fetched: LiveScore[];
  if (KEY) {
    fetched = [];
    for (let i = 0; i < missing.length; i += 20) {
      const rows = await call({ ids: missing.slice(i, i + 20).join("-") });
      for (const f of rows) {
        const finished = ["FT", "AET", "PEN"].includes(f.fixture.status.short);
        fetched.push({
          id: f.fixture.id,
          status: f.fixture.status.short,
          elapsed: f.fixture.status.elapsed,
          // After extra time `goals` includes ET goals; bets settle on 90 minutes.
          home: finished && f.score.fulltime.home != null ? f.score.fulltime.home : f.goals.home,
          away: finished && f.score.fulltime.away != null ? f.score.fulltime.away : f.goals.away,
        });
      }
    }
  } else {
    fetched = missing.map((id) => ({ id, status: "2H", elapsed: 63, home: id % 3, away: id % 2 }));
  }
  for (const f of fetched) liveCache.set(f.id, { at: now, data: f });
  return [...fresh, ...fetched];
}

// ---------------------------------------------------------------------------
// Sample data for demo mode

const SAMPLE: [string, string, string, string][] = [
  ["Premier League", "England", "Liverpool", "Everton"],
  ["Premier League", "England", "Chelsea", "Aston Villa"],
  ["Premier League", "England", "Tottenham", "Newcastle"],
  ["La Liga", "Spain", "Atletico Madrid", "Sevilla"],
  ["La Liga", "Spain", "Real Sociedad", "Villarreal"],
  ["Serie A", "Italy", "Juventus", "Bologna"],
  ["Serie A", "Italy", "AC Milan", "Torino"],
  ["Bundesliga", "Germany", "Bayer Leverkusen", "Freiburg"],
  ["Ligue 1", "France", "Marseille", "Lyon"],
  ["NBC Premier League", "Tanzania", "Azam FC", "Singida Black Stars"],
  ["NBC Premier League", "Tanzania", "Simba SC", "Tabora United"],
  ["Eredivisie", "Netherlands", "Ajax", "AZ Alkmaar"],
];

function sampleFixtures(date: string): Fixture[] {
  const seed = Number(date.replaceAll("-", "")) % 1000;
  return SAMPLE.map(([league, country, home, away], i) => ({
    id: seed * 100 + i + 1,
    league, country, home, away,
    kickoffAt: new Date(`${date}T${String(12 + (i % 10)).padStart(2, "0")}:${i % 2 ? "30" : "00"}:00Z`).toISOString(),
    status: "NS", homeGoals: null, awayGoals: null,
  }));
}

/** Demo results: a finished match with a score derived from the id. */
function sampleResult(id: number): Fixture {
  return {
    id, league: "", country: "", home: "", away: "", kickoffAt: new Date().toISOString(),
    status: id % 17 === 0 ? "PST" : "FT",
    homeGoals: id % 17 === 0 ? null : (id * 7) % 4,
    awayGoals: id % 17 === 0 ? null : (id * 3) % 3,
  };
}
