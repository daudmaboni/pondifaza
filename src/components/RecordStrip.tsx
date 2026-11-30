"use client";

import Link from "next/link";
import { useT } from "./LangProvider";
import type { Record30 } from "@/lib/views";

/**
 * The full 30-day record, losses included (replaces the "6 of last 7" streak,
 * which looks cherry-picked). Every settled day is one square.
 */
export function RecordStrip({ r, title }: { r: Record30; title?: string }) {
  const t = useT();
  title ??= t.record.title;
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl bg-card p-4" aria-label={title}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-[13px] font-bold text-ink-2">{title}</h2>
        <Link href="/matokeo" className="tap text-[13px] font-bold text-pitch">{t.record.seeAll}</Link>
      </div>
      <div className="flex items-baseline gap-4">
        <Stat n={r.won} label={t.record.won} cls="text-won" />
        <Stat n={r.lost} label={t.record.lost} cls="text-lost" />
        <Stat n={r.void} label={t.record.void} cls="text-muted" />
      </div>
      <div className="flex gap-[3px]" role="img" aria-label={`${r.won} ${t.record.won}, ${r.lost} ${t.record.lost}, ${r.void} ${t.record.void}`}>
        {r.days.map((d) => (
          <span
            key={d.date}
            title={d.date}
            className={`h-3.5 flex-1 rounded-[3px] ${d.status === "won" ? "bg-won" : d.status === "lost" ? "bg-lost" : "bg-void"}`}
          />
        ))}
      </div>
    </section>
  );
}

function Stat({ n, label, cls }: { n: number; label: string; cls: string }) {
  return (
    <div><span className={`font-display text-[30px] font-extrabold ${cls}`}>{n}</span> <span className="text-xs text-muted">{label}</span></div>
  );
}
