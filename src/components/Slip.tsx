"use client";

import type { Pick, Slip } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import { dict } from "@/lib/i18n";
import { useLang, useT } from "./LangProvider";
import { odds, selectionLabel, timeHM } from "@/lib/format";
import { totalOdds } from "@/lib/settle";
import { CopyButton } from "./CopyButton";
import { ResultBadge } from "./ResultBadge";

const PALETTE = ["#C8102E", "#034694", "#6CABDD", "#1B458F", "#FDB913", "#00A650", "#7A263A", "#EF0107", "#132257", "#DA291C"];

/** Colour badge with the team's initials (we don't use club logos: they are trademarks). */
export function TeamBadge({ name }: { name: string }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const bg = PALETTE[h % PALETTE.length];
  const light = bg === "#FDB913" || bg === "#6CABDD";
  return (
    <span
      aria-hidden
      className="flex size-[30px] flex-none items-center justify-center rounded-full border-2 border-white text-[9px] font-extrabold shadow-[0_0_0_1px_var(--color-line)]"
      style={{ background: bg, color: light ? "#111" : "#fff" }}
    >
      {name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}
    </span>
  );
}

export function slipText(slip: Slip, lang: Lang = "sw") {
  const t = dict[lang].slip;
  const lines = slip.picks.map(
    (p) => `${p.home} vs ${p.away} (${timeHM(p.kickoffAt)}) — ${selectionLabel(p.selection, p.home, p.away, lang)} @ ${odds(p.odds)}`,
  );
  return `${t.textHeader(slip.date)}\n${lines.join("\n")}\n${t.textTotal}: ${odds(totalOdds(slip.picks))}`;
}

function PickRow({ p, showResult }: { p: Pick; showResult: boolean }) {
  const lang = useLang();
  return (
    <li className="flex flex-col gap-2 border-b border-chalk px-4 py-3.5 last:border-b-0">
      <div className="flex justify-between gap-3 text-xs font-semibold text-muted">
        <span className="truncate">{p.league}</span>
        <span className="flex-none font-bold text-ink-2">{timeHM(p.kickoffAt)}</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[16px] font-bold"><TeamBadge name={p.home} /><span className="leading-tight">{p.home}</span></div>
          <div className="flex items-center gap-2 text-[16px] font-bold"><TeamBadge name={p.away} /><span className="leading-tight">{p.away}</span></div>
        </div>
        {showResult && p.homeGoals != null && (
          <div className="font-display text-2xl font-extrabold leading-tight text-ink-2">
            {p.homeGoals}<br />{p.awayGoals}
          </div>
        )}
        <div className="flex w-[clamp(96px,30vw,112px)] flex-none flex-col items-center gap-0.5 rounded-xl bg-chalk px-2 py-2 text-center">
          <span className="text-[12px] leading-tight font-semibold text-ink-2">{selectionLabel(p.selection, p.home, p.away, lang)}</span>
          <span className="flex items-center gap-1.5">
            <span className="font-display text-[26px] leading-none font-extrabold">{odds(p.odds)}</span>
            {showResult && p.state !== "pending" && <ResultBadge state={p.state} small />}
          </span>
        </div>
      </div>
    </li>
  );
}

/** Total odds + copy, on the tear-off stub of a ticket. */
export function TicketStub({ count, total, copyText, dark = false }: { count: number; total: number; copyText: string; dark?: boolean }) {
  const t = useT();
  return (
    <div
      className={`ticket-stub flex items-center justify-between gap-3 px-4 pt-4 pb-3.5 ${dark ? "bg-vip-ink text-white [--tear:#2b3a30]" : "bg-card"}`}
    >
      <div>
        <div className={`text-xs font-semibold ${dark ? "text-gold-foil" : "text-muted"}`}>{t.slip.totalOdds(count)}</div>
        <div className={`font-display text-[44px] leading-none font-extrabold ${dark ? "text-white" : "text-ink"}`}>{odds(total)}</div>
      </div>
      <CopyButton text={copyText} />
    </div>
  );
}

/** The free slip as a paper betting ticket with a tear-off stub. */
export function SlipCard({ slip, label }: { slip: Slip; label?: string }) {
  const t = useT();
  const lang = useLang();
  label ??= t.home.slipTitle.leo;
  const settled = slip.status !== "pending";
  return (
    <section className="reveal text-ink drop-shadow-[0_10px_18px_rgba(0,0,0,0.28)]" aria-label={label}>
      <div className="ticket-top bg-card pb-2">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          <div className="min-w-0">
            <span className="text-xs font-bold text-won">{t.slip.free}</span>
            <h2 className="font-display text-[26px] leading-none font-extrabold">{label}</h2>
          </div>
          {settled ? (
            <ResultBadge state={slip.status} />
          ) : (
            <p className="text-right text-xs leading-tight text-muted">
              {t.slip.posted(timeHM(slip.publishedAt))}<br />{t.slip.beforeKickoff}
            </p>
          )}
        </div>
        <ul>{slip.picks.map((p) => <PickRow key={p.id} p={p} showResult={settled || p.state !== "pending"} />)}</ul>
      </div>
      <TicketStub count={slip.picks.length} total={totalOdds(slip.picks)} copyText={slipText(slip, lang)} />
    </section>
  );
}

export { PickRow };
