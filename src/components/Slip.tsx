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
    <li className="flex flex-col gap-2.5 border-b border-[#EEF1EF] px-4 py-3">
      <div className="flex justify-between text-[11px] font-bold tracking-wide text-muted uppercase">
        <span>{p.league}</span>
        <span className="text-pitch">{timeHM(p.kickoffAt)}</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[15px] font-bold"><TeamBadge name={p.home} />{p.home}</div>
          <div className="flex items-center gap-2 text-[15px] font-bold"><TeamBadge name={p.away} />{p.away}</div>
        </div>
        {showResult && p.homeGoals != null && (
          <div className="font-display text-2xl font-extrabold leading-tight text-ink-2">
            {p.homeGoals}<br />{p.awayGoals}
          </div>
        )}
        <div className="flex min-w-[118px] flex-col overflow-hidden rounded-[10px] border-[1.5px] border-pitch">
          <div className="bg-pitch px-2 py-1.5 text-center text-[11px] font-bold leading-tight text-white">
            {selectionLabel(p.selection, p.home, p.away, lang)}
          </div>
          <div className="flex items-center justify-center gap-1.5 bg-accent py-0.5">
            <span className="font-display text-2xl font-extrabold">{odds(p.odds)}</span>
            {showResult && p.state !== "pending" && <ResultBadge state={p.state} small />}
          </div>
        </div>
      </div>
    </li>
  );
}

/** The free slip as a betting coupon: green pick box, yellow odds pill, green total bar. */
export function SlipCard({ slip, label }: { slip: Slip; label?: string }) {
  const t = useT();
  const lang = useLang();
  label ??= t.home.slipTitle.leo;
  const settled = slip.status !== "pending";
  return (
    <section className="reveal overflow-hidden rounded-2xl bg-card shadow-[0_1px_0_#D5DCD7]" aria-label={label}>
      <div className="flex items-center justify-between border-b border-[#EEF1EF] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-won px-2 py-1 text-[11px] font-extrabold text-white">{t.slip.free}</span>
          <h2 className="font-display text-[21px] font-extrabold">{label}</h2>
        </div>
        {settled ? (
          <ResultBadge state={slip.status} />
        ) : (
          <p className="text-right text-[11px] leading-tight text-muted">
            {t.slip.posted(timeHM(slip.publishedAt))}<br />{t.slip.beforeKickoff}
          </p>
        )}
      </div>
      <ul>{slip.picks.map((p) => <PickRow key={p.id} p={p} showResult={settled || p.state !== "pending"} />)}</ul>
      <div className="flex items-center justify-between bg-pitch px-4 py-3 text-white">
        <div>
          <div className="text-xs opacity-80">{t.slip.totalOdds(slip.picks.length)}</div>
          <div className="font-display text-4xl leading-none font-extrabold text-accent">{odds(totalOdds(slip.picks))}</div>
        </div>
        <CopyButton text={slipText(slip, lang)} />
      </div>
    </section>
  );
}

export { PickRow };
