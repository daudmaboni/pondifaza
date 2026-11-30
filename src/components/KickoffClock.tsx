"use client";

import type { Pick } from "@/lib/types";
import { timeHM } from "@/lib/format";
import { useT } from "./LangProvider";
import { LIVE_WINDOW_MS, countdown, useNow } from "./useNow";
import { isFinished, isInPlay, useLive } from "./LiveScores";

/**
 * Match-clock chip for one pick: kickoff time, then a countdown in the last
 * hour, a pulsing LIVE while it's being played, FT once it's done.
 */
export function KickoffChip({ p }: { p: Pick }) {
  const now = useNow();
  const t = useT();
  const live = useLive(p.id);
  const ko = new Date(p.kickoffAt).getTime();
  const hm = timeHM(p.kickoffAt);

  // Real match state from the live feed wins over the kickoff-time guess.
  if (p.state === "pending" && isInPlay(live)) {
    const label = live!.status === "HT" ? t.slip.ht : live!.elapsed != null ? `${live!.elapsed}'` : t.slip.live;
    return (
      <span className="flex flex-none items-center gap-1 rounded-full bg-lost px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">
        <span className="live-dot size-1.5 rounded-full bg-white" aria-hidden />
        {label}
      </span>
    );
  }
  if (p.state === "pending" && isFinished(live)) {
    return <span className="flex-none rounded-full bg-chalk px-2 py-0.5 text-[11px] font-semibold text-ink-2">{t.slip.ft}</span>;
  }

  if (now == null) return <span className="flex-none font-medium tabular-nums text-ink-2">{hm}</span>;

  const diff = ko - now;
  if (p.state !== "pending" || diff < -LIVE_WINDOW_MS) {
    return <span className="flex-none rounded-full bg-chalk px-2 py-0.5 text-[11px] font-semibold text-ink-2">{t.slip.ft}</span>;
  }
  if (diff <= 0) {
    return (
      <span className="flex flex-none items-center gap-1 rounded-full bg-lost px-1.5 py-0.5 text-[11px] font-semibold text-white">
        <span className="live-dot size-1.5 rounded-full bg-white" aria-hidden />
        {t.slip.live}
      </span>
    );
  }
  if (diff <= 60 * 60 * 1000) {
    return <span className="flex-none font-semibold tabular-nums text-won">{countdown(diff)}</span>;
  }
  return <span className="flex-none font-medium tabular-nums text-ink-2">{hm}</span>;
}

/**
 * The home page's scoreboard bar: counts down to the next pending kickoff,
 * or shows how many games are live right now.
 */
export function NextKickoff({ kickoffs }: { kickoffs: string[] }) {
  const now = useNow();
  const t = useT();
  if (!kickoffs.length) return null;
  const times = kickoffs.map((k) => new Date(k).getTime()).sort((a, b) => a - b);
  const ref = now ?? 0;
  const live = now == null ? 0 : times.filter((k) => k <= ref && ref - k < LIVE_WINDOW_MS).length;
  const next = times.find((k) => k > ref);
  if (now != null && !live && !next) return null;

  return (
    <section className="card flex items-center gap-3 px-5 py-3.5" aria-live="polite">
      {live > 0 ? (
        <>
          <span className="flex items-center gap-1.5 rounded-full bg-lost px-2.5 py-1 text-xs font-semibold text-white">
            <span className="live-dot size-2 rounded-full bg-white" aria-hidden />
            {t.slip.live}
          </span>
          <span className="text-sm font-medium text-ink">{t.home.liveNow(live)}</span>
        </>
      ) : (
        <span className="text-sm text-muted">{t.home.nextKickoff}</span>
      )}
      {next != null && (
        <span className="ml-auto font-display text-[26px] leading-none font-medium tabular-nums text-ink">
          {now == null ? "--:--" : countdown(next - now)}
        </span>
      )}
    </section>
  );
}
