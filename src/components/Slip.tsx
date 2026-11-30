"use client";

import type { Pick, Slip } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import { DEFAULT_LANG, dict } from "@/lib/i18n";
import { useLang, useT } from "./LangProvider";
import { odds, selectionLabel, timeHM } from "@/lib/format";
import { settleSelection, totalOdds } from "@/lib/settle";
import { isFinished, isInPlay, useLive } from "./LiveScores";
import { CopyButton } from "./CopyButton";
import { ResultBadge } from "./ResultBadge";
import { KickoffChip } from "./KickoffClock";

/** Neutral monogram with the team's initials (we don't use club logos: they are trademarks). */
export function TeamBadge({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-7 flex-none items-center justify-center rounded-full bg-chalk text-[9px] font-semibold tracking-wide text-ink-2"
    >
      {name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}
    </span>
  );
}

export function slipText(slip: Slip, lang: Lang = DEFAULT_LANG) {
  const t = dict[lang].slip;
  const lines = slip.picks.map(
    (p) => `${p.home} vs ${p.away} (${timeHM(p.kickoffAt)}) — ${selectionLabel(p.selection, p.home, p.away, lang)} @ ${odds(p.odds)}`,
  );
  return `${t.textHeader(slip.date)}\n${lines.join("\n")}\n${t.textTotal}: ${odds(totalOdds(slip.picks))}`;
}

function PickRow({ p, showResult }: { p: Pick; showResult: boolean }) {
  const lang = useLang();
  const t = useT();
  const live = useLive(p.id);
  const done = showResult && p.state !== "pending";
  // While the match is on (or just finished but not settled yet), show the
  // live score and whether the pick would land if it ended now.
  const running = p.state === "pending" && (isInPlay(live) || isFinished(live)) && live!.home != null && live!.away != null;
  const provisional = running ? settleSelection(p.selection, live!.home!, live!.away!) : null;
  const homeGoals = running ? live!.home : showResult ? p.homeGoals : null;
  const awayGoals = running ? live!.away : showResult ? p.awayGoals : null;
  const tint = done ? p.state : provisional;
  return (
    <li className="flex flex-col gap-2.5 border-t border-line px-5 py-4 first:border-t-0">
      <div className="flex justify-between gap-3 text-[12px] text-muted">
        <span className="truncate">{p.league}</span>
        <KickoffChip p={p} />
      </div>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {[p.home, p.away].map((team, i) => (
            <div key={i} className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
              <TeamBadge name={team} />
              <span className="min-w-0 flex-1 truncate leading-tight">{team}</span>
              {homeGoals != null && (
                <span className={`font-display text-[17px] font-semibold tabular-nums ${running ? "text-ink" : "text-ink-2"}`}>{i === 0 ? homeGoals : awayGoals}</span>
              )}
            </div>
          ))}
        </div>
        <div
          className={`flex w-[clamp(98px,30vw,116px)] flex-none flex-col items-center gap-1 rounded-[18px] border px-2 py-2.5 text-center ${
            tint === "won" ? "border-won/30 bg-won-soft" : tint === "lost" ? "border-lost/30 bg-lost-soft" : "border-transparent bg-chalk"
          }`}
        >
          <span className="text-[11.5px] leading-tight text-ink-2">{selectionLabel(p.selection, p.home, p.away, lang)}</span>
          <span className="flex items-center gap-1.5">
            <span className="font-display text-[24px] leading-none font-medium tabular-nums">{odds(p.odds)}</span>
            {done && <ResultBadge state={p.state} small />}
          </span>
          {provisional && provisional !== "void" && (
            <span className={`text-[10.5px] leading-tight font-semibold ${provisional === "won" ? "text-won" : "text-lost"}`}>
              {isFinished(live) ? t.slip.finalPending : provisional === "won" ? t.slip.onTrack : t.slip.offTrack}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}

/** Total odds + copy, at the foot of a slip card. */
export function TicketStub({ count, total, copyText, dark = false }: { count: number; total: number; copyText: string; dark?: boolean }) {
  const t = useT();
  return (
    <div className={`flex items-center justify-between gap-3 px-5 py-4 ${dark ? "vip-tint" : "border-t border-line bg-chalk/60"}`}>
      <div>
        <div className={`text-[12px] ${dark ? "text-vsub" : "text-muted"}`}>{t.slip.totalOdds(count)}</div>
        <div className={`font-display text-[40px] leading-[1.05] font-medium tabular-nums ${dark ? "text-white" : "text-ink"}`}>{odds(total)}</div>
      </div>
      <CopyButton text={copyText} gold={dark} />
    </div>
  );
}

/** Small pill that says which slip this is. */
export function TierPill({ vip = false, label }: { vip?: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${vip ? "bg-gem-soft text-gem" : "bg-won-soft text-won"}`}>
      <span className={`size-1.5 rounded-full ${vip ? "bg-gem" : "bg-won"}`} aria-hidden />
      {label}
    </span>
  );
}

/** The free slip: a clean white card. */
export function SlipCard({ slip, label }: { slip: Slip; label?: string }) {
  const t = useT();
  const lang = useLang();
  label ??= t.home.slipTitle.leo;
  const settled = slip.status !== "pending";
  return (
    <section className="card reveal overflow-hidden text-ink" aria-label={label}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
        <div className="min-w-0">
          <TierPill label={t.slip.free} />
          <h2 className="mt-2 font-display text-[26px] leading-none font-medium">{label}</h2>
        </div>
        {settled ? (
          <ResultBadge state={slip.status} />
        ) : (
          <p className="pt-1 text-right text-[12px] leading-snug text-muted">
            {t.slip.posted(timeHM(slip.publishedAt))}<br />{t.slip.beforeKickoff}
          </p>
        )}
      </div>
      <ul>{slip.picks.map((p) => <PickRow key={p.id} p={p} showResult={settled || p.state !== "pending"} />)}</ul>
      <TicketStub count={slip.picks.length} total={totalOdds(slip.picks)} copyText={slipText(slip, lang)} />
    </section>
  );
}

export { PickRow };
