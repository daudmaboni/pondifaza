"use client";

import Link from "next/link";
import { useState } from "react";
import { PendingHint } from "@/components/PendingHint";

const DAYS = ["jana", "leo", "kesho"] as const;
type DayKey = (typeof DAYS)[number];

/**
 * Yesterday | Today | Tomorrow. Changing ?d= stays on the same page, so the
 * loading skeleton never shows; before, the pill sat still until the server
 * answered and the tap felt dead. Now the pill moves the moment you tap
 * (optimistic), the tapped day shimmers while its slips load, and all three
 * days are prefetched so the switch is usually instant.
 */
export function DayTabs({ current, labels, aria }: { current: DayKey; labels: Record<DayKey, string>; aria: string }) {
  // The tap only counts while we are still on the day it was made from.
  const [tap, setTap] = useState<{ to: DayKey; from: DayKey } | null>(null);
  const shown = tap && tap.from === current ? tap.to : current;
  const index = DAYS.indexOf(shown);

  return (
    <nav className="glass-track relative flex rounded-full p-1 lg:w-[400px]" aria-label={aria}>
      {/* White outlined pill that slides to the chosen day. */}
      <span
        aria-hidden
        className="glass-lens absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {DAYS.map((key) => {
        const on = key === shown;
        return (
          <Link
            key={key}
            href={key === "leo" ? "/" : `/?d=${key}`}
            prefetch
            scroll={false}
            onClick={() => setTap({ to: key, from: current })}
            aria-current={key === current ? "page" : undefined}
            className={`press relative flex min-h-11 flex-1 items-center justify-center rounded-full text-[15px] font-medium transition-colors duration-150 ${
              on ? "text-ink font-semibold" : "text-ink-2 hover:text-ink"
            }`}
          >
            {labels[key]}
            <PendingHint />
          </Link>
        );
      })}
    </nav>
  );
}
