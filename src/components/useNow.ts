"use client";

import { useSyncExternalStore } from "react";

/**
 * One shared ticking clock for every live chip on the page.
 * Returns null on the server and during hydration, so the server HTML
 * (plain kickoff times) never mismatches; live labels appear right after.
 */
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let now = 0;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(cb);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function useNow(): number | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

// Stable between ticks: only the interval moves `now` forward.
function snapshot() {
  if (!now) now = Date.now();
  return now;
}

/** A match counts as "live" for this long after kickoff (90' + half-time + stoppage). */
export const LIVE_WINDOW_MS = 115 * 60 * 1000;

export function countdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
