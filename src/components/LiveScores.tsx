"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { LiveScore } from "@/lib/types";

/** Live score per pick id, filled by polling /api/live while matches are on. */
const LiveContext = createContext<Record<string, LiveScore>>({});
export const useLive = (pickId: string): LiveScore | undefined => useContext(LiveContext)[pickId];

const POLL_MS = 30_000;
const IN_PLAY = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT", "SUSP"]);
export const isInPlay = (s?: LiveScore) => Boolean(s && IN_PLAY.has(s.status));
export const isFinished = (s?: LiveScore) => Boolean(s && ["FT", "AET", "PEN"].includes(s.status));

/**
 * Wraps a day's slips. Polls while any pending pick has kicked off (or kicks
 * off soon), pauses when the tab is hidden, and refreshes the page when the
 * server settles a match so the won/lost badges come from the database.
 */
export function LiveProvider({ date, kickoffs, children }: { date: string; kickoffs: string[]; children: React.ReactNode }) {
  const [picks, setPicks] = useState<Record<string, LiveScore>>({});
  const router = useRouter();
  const key = kickoffs.join(",");

  useEffect(() => {
    const times = key ? key.split(",").map((k) => new Date(k).getTime()) : [];
    if (!times.length) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      const now = Date.now();
      const relevant = times.some((t) => t - now < 2 * 60_000 && now - t < 6 * 3_600_000);
      if (relevant && document.visibilityState === "visible") {
        try {
          const res = await fetch(`/api/live?d=${date}`, { cache: "no-store" });
          if (res.ok) {
            const body = (await res.json()) as { picks: Record<string, LiveScore>; settled: number };
            if (!stop) setPicks(body.picks);
            if (body.settled > 0 && !stop) router.refresh();
          }
        } catch {
          /* offline: keep the last scores */
        }
      }
      if (!stop) timer = setTimeout(tick, POLL_MS);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        tick();
      }
    };
    tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [date, key, router]);

  return <LiveContext.Provider value={picks}>{children}</LiveContext.Provider>;
}
