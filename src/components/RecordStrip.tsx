"use client";

import Link from "next/link";
import { useT } from "./LangProvider";
import type { Record30 } from "@/lib/views";

/**
 * The full 30-day record, losses included, drawn straight on the pitch.
 * Every settled day is one square; days not played yet are empty outlines,
 * so a new site shows an honest "starting now" instead of 0 / 0 / 0.
 */
export function RecordStrip({ r, title }: { r: Record30; title?: string }) {
  const t = useT();
  title ??= t.record.title;
  const decided = r.won + r.lost;
  const rate = decided ? Math.round((r.won / decided) * 100) : 0;
  // Current winning run, newest first; voids don't break it.
  let streak = 0;
  for (const d of [...r.days].reverse()) {
    if (d.status === "void") continue;
    if (d.status !== "won") break;
    streak++;
  }
  const slots = Array.from({ length: 30 }, (_, i) => r.days[r.days.length - 30 + i]);
  return (
    <section className="card flex flex-col gap-4 p-5" aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[20px] font-medium">{title}</h2>
        <Link href="/matokeo" className="tap flex-none text-sm font-semibold text-accent">{t.record.seeAll} →</Link>
      </div>
      {r.total > 0 && (
        <div className="flex items-end gap-6">
          <div>
            <div className="font-display text-[48px] leading-none font-medium tabular-nums">{rate}%</div>
            <div className="mt-1 text-[12px] text-muted">{t.record.winRate}</div>
          </div>
          <div className="flex gap-5 pb-0.5">
            <Stat n={r.won} label={t.record.won} cls="text-won" />
            <Stat n={r.lost} label={t.record.lost} cls="text-lost" />
            <Stat n={r.void} label={t.record.void} cls="text-muted" />
          </div>
        </div>
      )}
      <div className="flex h-9 items-end gap-[3px]" role="img" aria-label={`${r.won} ${t.record.won}, ${r.lost} ${t.record.lost}, ${r.void} ${t.record.void}`}>
        {slots.map((d, i) => (
          <span
            key={d?.date ?? `e${i}`}
            title={d?.date}
            className={`flex-1 rounded-full ${
              !d ? "h-2 bg-chalk" : d.status === "won" ? "h-full bg-won" : d.status === "lost" ? "h-1/2 bg-lost" : "h-1/3 bg-void"
            }`}
          />
        ))}
      </div>
      {r.total === 0 ? (
        <p className="text-sm leading-snug text-muted">
          <strong className="font-semibold text-ink">{t.record.emptyTitle}.</strong> {t.record.emptyBody}
        </p>
      ) : (
        streak >= 2 && (
          <p className="self-start rounded-full bg-won-soft px-3 py-1.5 text-[13px] font-semibold text-accent">🔥 {t.record.streak(streak)}</p>
        )
      )}
    </section>
  );
}

function Stat({ n, label, cls }: { n: number; label: string; cls: string }) {
  return (
    <div>
      <div className={`font-display text-[22px] leading-none font-medium tabular-nums ${cls}`}>{n}</div>
      <div className="mt-1 text-[12px] text-muted">{label}</div>
    </div>
  );
}
