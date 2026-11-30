import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { TabHeader } from "@/components/AppHeader";
import { ChevronIcon } from "@/components/icons";
import { ResultBadge } from "@/components/ResultBadge";
import { getStore } from "@/lib/store";
import { addDays, dayLabel, monthName, odds, selectionLabel, timeHM, tzDate } from "@/lib/format";
import { totalOdds } from "@/lib/settle";
import { record, winRate } from "@/lib/views";
import type { Slip, Tier } from "@/lib/types";
import { RememberTier } from "./RememberTier";
import { getLang, getT } from "@/lib/lang";
import { dict } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.results };
}

export default async function Results({ searchParams }: { searchParams: Promise<{ t?: string; m?: string }> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  // Reopen on the tab used last (Glide rule 5): URL first, then the saved choice.
  const saved = (await cookies()).get("pf_results_tier")?.value;
  const tier: Tier = (sp.t ?? saved) === "vip" ? "vip" : "free";

  const today = tzDate();
  const month = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const last = addDays(`${next}-01`, -1);

  // Everything settled is public, VIP included. Today's VIP stays hidden until settled.
  const slips = (await getStore().listSlips({ tier, from: first, to: last })).filter((s) => s.date < today || s.status !== "pending");
  const r = record(slips);
  // A day can hold several slips: green if every decided slip won, orange if every one lost, half-and-half if mixed.
  const byDate = new Map<string, Slip[]>();
  for (const s of slips) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  const dayStatus = (list?: Slip[]): Slip["status"] | "mixed" | undefined => {
    if (!list?.length) return undefined;
    const st = new Set(list.map((s) => s.status));
    if (st.has("won") && st.has("lost")) return "mixed";
    return st.has("won") ? "won" : st.has("lost") ? "lost" : st.has("void") ? "void" : "pending";
  };

  const offset = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7; // Monday first
  const daysInMonth = Number(last.slice(8));
  const cells: ({ day: number; status?: ReturnType<typeof dayStatus>; date: string } | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const date = `${month}-${String(i + 1).padStart(2, "0")}`;
      return { day: i + 1, date, status: dayStatus(byDate.get(date)) };
    }),
  ];

  const q = (tt: Tier, mm = month) => `/matokeo?t=${tt}${mm !== today.slice(0, 7) ? `&m=${mm}` : ""}`;

  return (
    <>
      <RememberTier tier={tier} />
      <TabHeader
        title={t.results.title}
        aside={
          <nav className="glass-track flex flex-none rounded-full p-[3px]" aria-label={t.results.tierAria}>
            {(["free", "vip"] as const).map((tt) => (
              <Link
                key={tt}
                href={q(tt)}
                scroll={false}
                aria-current={tt === tier ? "page" : undefined}
                className={`press flex min-h-[34px] items-center rounded-full px-3.5 text-[13px] font-semibold ${
                  tt === tier ? "glass-lens text-ink" : "text-muted"
                }`}
              >
                {tt === "free" ? t.results.free : "VIP"}
              </Link>
            ))}
          </nav>
        }
      />

      <main className="mx-auto flex max-w-3xl flex-col gap-3 px-3 pt-5 lg:grid lg:max-w-6xl lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-8 lg:px-5 lg:pt-6">
        <div className="flex flex-col gap-3 lg:sticky lg:top-24">
        {r.total > 0 && <section className="grid grid-cols-4 gap-1.5">
          {[
            { label: t.results.stats.slips, v: r.total, cls: "" },
            { label: t.results.stats.won, v: r.won, cls: "text-won" },
            { label: t.results.stats.lost, v: r.lost, cls: "text-lost" },
            { label: t.results.stats.void, v: r.void, cls: "text-muted" },
          ].map((s) => (
            <div key={s.label} className="card !rounded-2xl px-2 py-3 text-center">
              <p className={`font-display text-[28px] leading-tight font-medium ${s.cls}`}>{s.v}</p>
              <p className="text-[11px] text-muted">{s.label}</p>
            </div>
          ))}
        </section>}

        <section className="card p-5">
          <div className="mb-2.5 flex items-center justify-between">
            <Link href={q(tier, prev)} aria-label={t.results.prevMonth} className="press flex size-10 items-center justify-center rounded-full border border-line">
              <ChevronIcon size={18} className="rotate-90" />
            </Link>
            <div className="text-center">
              <h2 className="font-display text-xl font-medium">{monthName(m - 1, lang)} {y}</h2>
              <p className="text-xs text-muted">{t.results.winRate} <strong className="text-ink">{winRate(r)}%</strong> {t.results.voidNote}</p>
            </div>
            {next <= today.slice(0, 7) ? (
              <Link href={q(tier, next)} aria-label={t.results.nextMonth} className="press flex size-10 items-center justify-center rounded-full border border-line">
                <ChevronIcon size={18} className="-rotate-90" />
              </Link>
            ) : <span className="size-10" />}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {t.date.weekShort.map((w) => <span key={w} className="pb-0.5 text-center text-[10px] font-semibold text-[#7A8780]">{w}</span>)}
            {cells.map((c, i) => {
              if (!c) return <span key={`e${i}`} />;
              const st = c.status;
              const cls = c.date === today
                ? "ring-2 ring-accent ring-inset text-accent"
                : st === "won" ? "bg-won text-white" : st === "lost" ? "bg-lost text-white" : st === "mixed" ? "bg-[linear-gradient(135deg,var(--color-won)_50%,var(--color-lost)_50%)] text-white" : st === "void" ? "bg-void text-ink-2" : "bg-chalk text-[#9AA6A0]";
              return (
                <span key={c.date} className={`flex aspect-square items-center justify-center rounded-full text-xs font-medium ${cls}`}>
                  {c.day}
                </span>
              );
            })}
          </div>
        </section>
        </div>

        <div className="flex flex-col gap-3">
        <h2 className="mt-1 px-0.5 font-display text-[22px] font-medium">{t.results.past}</h2>
        {slips.length === 0 && (
          <div className="card flex flex-col gap-2 p-5 text-[15px] leading-snug text-muted">
            <p>{t.results.empty(tier === "vip", monthName(m - 1, lang), y)} {t.record.emptyBody}</p>
            <Link href={q(tier, prev)} className="tap self-start font-semibold text-accent">{t.results.seePrev} →</Link>
          </div>
        )}
        {slips.map((s) => (
          <details key={s.id} className="card group overflow-hidden">
            <summary className="press flex cursor-pointer list-none items-center gap-3 px-3.5 py-3 [&::-webkit-details-marker]:hidden">
              <span className={`flex size-9 flex-none items-center justify-center rounded-full text-[13px] font-semibold ${
                s.status === "won" ? "bg-won-soft text-won" : s.status === "lost" ? "bg-lost-soft text-lost" : s.status === "void" ? "bg-chalk text-muted" : "bg-chalk"
              }`}>
                {s.status === "won" ? "W" : s.status === "lost" ? "L" : s.status === "void" ? "V" : "…"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">{dayLabel(s.date, lang)}</span>
                <span className="block text-xs text-muted">{t.results.rowMeta(s.picks.length, timeHM(s.publishedAt))}</span>
              </span>
              <span className="font-display text-[22px] font-medium tabular-nums">{odds(totalOdds(s.picks))}</span>
              <ChevronIcon size={18} className="text-muted transition-transform group-open:rotate-180" />
            </summary>
            <ul className="border-t border-line px-3.5 pt-1 pb-2.5">
              {s.picks.map((p) => (
                <li key={p.id} className="flex items-center gap-2.5 py-2 text-[13px]">
                  <span className="flex-1">
                    <span className="block font-semibold">
                      {p.home} vs {p.away}{" "}
                      {p.homeGoals != null && <span className="font-medium text-muted">{p.homeGoals}–{p.awayGoals}</span>}
                    </span>
                    <span className="block text-xs text-muted">
                      {selectionLabel(p.selection, p.home, p.away, lang)}
                      {p.state === "void" && p.reviewReason ? ` · ${p.reviewReason}` : ""}
                    </span>
                  </span>
                  <span className="font-semibold">{odds(p.odds)}</span>
                  <ResultBadge state={p.state} small />
                </li>
              ))}
            </ul>
          </details>
        ))}
        <p className="px-2 text-center text-xs leading-relaxed text-muted">
          {t.results.footer}{" "}
          <Link href="/jinsi" className="tap font-semibold text-ink underline underline-offset-2">{t.results.howLink}</Link>
        </p>
        </div>
      </main>
    </>
  );
}
