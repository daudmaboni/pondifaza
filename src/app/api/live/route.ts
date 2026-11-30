import { NextResponse, type NextRequest } from "next/server";
import { currentUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { liveByIds } from "@/lib/football";
import type { LiveScore } from "@/lib/types";
import { runSettlement } from "@/lib/engine";
import { FINISHED } from "@/lib/settle";

/**
 * Live scores for the picks on one day's slips, polled by open slips.
 * Only picks this visitor may see are returned (a locked VIP slip stays
 * locked: its fixtures and scores are never sent).
 *
 * When a match has just finished, the results engine is run straight away
 * (at most once every 2 minutes) instead of waiting for the 15-minute cron,
 * so the slip turns won/lost as soon as the final whistle goes.
 */

export type LiveResponse = { picks: Record<string, LiveScore>; settled: number };

const g = globalThis as unknown as { __pfLastSettle?: number };

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("d") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "Bad date" }, { status: 400 });

  const store = getStore();
  const [user, free, vip] = await Promise.all([currentUser(), store.getSlips(date, "free"), store.getSlips(date, "vip")]);
  const entitled = Boolean(user?.isAdmin) || Boolean(await vipUntil(user));

  const visible = [
    ...free.flatMap((s) => s.picks),
    ...vip.filter((s) => entitled || s.status !== "pending").flatMap((s) => s.picks),
  ];
  const now = Date.now();
  // Only matches that have kicked off and aren't long over.
  const started = visible.filter((p) => {
    const ko = new Date(p.kickoffAt).getTime();
    return ko <= now + 60_000 && now - ko < 6 * 3_600_000;
  });

  const ids = [...new Set(started.map((p) => p.fixtureId))];
  let scores: LiveScore[] = [];
  try {
    scores = ids.length ? await liveByIds(ids) : [];
  } catch (e) {
    console.error("live scores failed", e);
  }
  const byId = new Map(scores.map((s) => [s.id, s]));

  const picks: Record<string, LiveScore> = {};
  for (const p of started) {
    const s = byId.get(p.fixtureId);
    if (s) picks[p.id] = s;
  }

  let settled = 0;
  const justFinished = started.some((p) => p.state === "pending" && FINISHED.has(byId.get(p.fixtureId)?.status ?? ""));
  if (justFinished && now - (g.__pfLastSettle ?? 0) > 2 * 60_000) {
    g.__pfLastSettle = now;
    try {
      settled = (await runSettlement()).settled;
    } catch (e) {
      console.error("settlement from live failed", e);
    }
  }

  return NextResponse.json({ picks, settled } satisfies LiveResponse, { headers: { "Cache-Control": "private, no-store" } });
}
