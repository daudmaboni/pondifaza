"use client";

import Link from "next/link";
import { useLang, useT } from "./LangProvider";
import type { VipView } from "@/lib/views";
import { odds, timeHM } from "@/lib/format";
import { totalOdds } from "@/lib/settle";
import { PLANS } from "@/lib/config";
import { LockIcon } from "./icons";
import { PickRow, slipText } from "./Slip";
import { CopyButton } from "./CopyButton";
import { ResultBadge } from "./ResultBadge";

function Tag() {
  return (
    <span className="rounded-md bg-gradient-to-b from-[#FFE27A] to-gold px-2 py-1 text-[11px] font-extrabold text-vip">VIP</span>
  );
}

export function VipCard({ view }: { view: VipView }) {
  const t = useT();
  const lang = useLang();
  if (view.kind === "teaser") {
    return (
      <section className="reveal flex flex-col gap-2.5 rounded-2xl border border-[#3A2F0B] bg-vip p-4 text-white" aria-label={t.vipCard.title}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Tag /><h2 className="font-display text-[21px] font-extrabold">{t.vipCard.title}</h2></div>
          <div className="text-right">
            <div className="text-[10px] text-[#BFB38A]">{t.vipCard.totalOdds}</div>
            <div className="font-display text-[26px] leading-none font-extrabold text-accent">{odds(view.totalOdds)}</div>
          </div>
        </div>
        <ul className="flex flex-col gap-2">
          {view.rows.map((r, i) => (
            <li key={i} className="flex items-center gap-2.5 rounded-[10px] bg-vip-2 px-3 py-2.5">
              <LockIcon size={16} className="text-accent" />
              <span className="flex-1 text-[13px] text-[#D8D2BE]">{r.league} · {timeHM(r.kickoffAt)}</span>
              <span className="h-[22px] w-[46px] rounded-md bg-[#2C2A20]" aria-hidden />
            </li>
          ))}
        </ul>
        <Link href="/vip" className="press flex h-[50px] items-center justify-center rounded-xl bg-accent text-[15px] font-extrabold text-vip">
          {t.vipCard.unlock(`TSh ${PLANS.wiki.priceTzs.toLocaleString("en-US")}`)}
        </Link>
      </section>
    );
  }

  const { slip } = view;
  return (
    <section className="reveal overflow-hidden rounded-2xl border border-[#3A2F0B] bg-card" aria-label={t.vipCard.title}>
      <div className="flex items-center justify-between bg-vip px-4 py-3 text-white">
        <div className="flex items-center gap-2"><Tag /><h2 className="font-display text-[21px] font-extrabold">{t.vipCard.title}</h2></div>
        {slip.status !== "pending" ? <ResultBadge state={slip.status} /> : <span className="text-[11px] text-[#BFB38A]">{t.slip.posted(timeHM(slip.publishedAt))}</span>}
      </div>
      <ul>{slip.picks.map((p) => <PickRow key={p.id} p={p} showResult={p.state !== "pending"} />)}</ul>
      <div className="flex items-center justify-between bg-vip px-4 py-3 text-white">
        <div>
          <div className="text-xs opacity-80">{t.slip.totalOdds(slip.picks.length)}</div>
          <div className="font-display text-4xl leading-none font-extrabold text-accent">{odds(totalOdds(slip.picks))}</div>
        </div>
        <CopyButton text={slipText(slip, lang)} />
      </div>
    </section>
  );
}
