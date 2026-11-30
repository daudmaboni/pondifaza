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
  const slots = Array.from({ length: 30 }, (_, i) => r.days[r.days.length - 30 + i]);
  return (
    <section className="flex flex-col gap-3 px-1 py-2" aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[22px] font-extrabold text-white">{title}</h2>
        <Link href="/matokeo" className="tap flex-none text-sm font-bold text-accent underline underline-offset-4">{t.record.seeAll}</Link>
      </div>
      <div className="grid grid-cols-[repeat(15,1fr)] gap-[4px]" role="img" aria-label={`${r.won} ${t.record.won}, ${r.lost} ${t.record.lost}, ${r.void} ${t.record.void}`}>
        {slots.map((d, i) => (
          <span
            key={d?.date ?? `e${i}`}
            title={d?.date}
            className={`aspect-square rounded-[4px] ${
              !d ? "border border-white/20" : d.status === "won" ? "bg-won" : d.status === "lost" ? "bg-lost" : "bg-on-field-2/60"
            }`}
          />
        ))}
      </div>
      {r.total === 0 ? (
        <p className="text-sm leading-snug text-on-field-2">
          <strong className="text-on-field">{t.record.emptyTitle}.</strong> {t.record.emptyBody}
        </p>
      ) : (
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <Stat n={r.won} label={t.record.won} cls="text-[#3ddc84]" />
          <Stat n={r.lost} label={t.record.lost} cls="text-[#ff8a5c]" />
          <Stat n={r.void} label={t.record.void} cls="text-on-field-2" />
        </div>
      )}
    </section>
  );
}

function Stat({ n, label, cls }: { n: number; label: string; cls: string }) {
  return (
    <div><span className={`font-display text-[30px] font-extrabold ${cls}`}>{n}</span> <span className="text-sm text-on-field-2">{label}</span></div>
  );
}
