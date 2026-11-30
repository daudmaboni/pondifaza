"use client";

import Link from "next/link";
import { useLang, useT } from "./LangProvider";
import type { VipView } from "@/lib/views";
import { odds, timeHM } from "@/lib/format";
import { totalOdds } from "@/lib/settle";
import { PLANS } from "@/lib/config";
import { GemChip, LockIcon } from "./icons";
import { PickRow, TicketStub, TierPill, slipText } from "./Slip";
import { ResultBadge } from "./ResultBadge";

const fromPrice = () => `TSh ${PLANS.wiki.priceTzs.toLocaleString("en-US")}`;

/** The VIP slip: an emerald-and-gold card. Locked picks show only league and time. */
export function VipCard({ view, n }: { view: VipView; n?: number }) {
  const t = useT();
  const lang = useLang();
  if (view.kind === "teaser") {
    return (
      <section className="forest reveal overflow-hidden rounded-[24px]" aria-label={t.vipCard.title}>
        <div className="px-5 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3"><div><TierPill vip label="VIP" />
          <h2 className="mt-2 font-display text-[26px] leading-none font-medium">{t.vipCard.title}{n ? ` #${n}` : ""}</h2></div><GemChip /></div>
          <ul className="mt-4 flex flex-col gap-1.5">
            {view.rows.map((r, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] px-3.5 py-3">
                <LockIcon size={15} className="flex-none text-gem" />
                <span className="min-w-0 flex-1 truncate text-sm text-white">{r.league}</span>
                <span className="flex-none text-sm tabular-nums text-vsub">{timeHM(r.kickoffAt)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3 border-t border-white/10 px-5 pt-4 pb-5">
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] text-vsub">{t.slip.totalOdds(view.legs)}</span>
            <span className="font-display text-[40px] leading-none font-medium tabular-nums">{odds(view.totalOdds)}</span>
          </div>
          <Link href="/vip" className="press flex h-[52px] items-center justify-center rounded-full btn-gold text-[15px] font-semibold">
            {t.vipCard.unlock(fromPrice())}
          </Link>
        </div>
      </section>
    );
  }

  const { slip } = view;
  return (
    <section className="card reveal overflow-hidden text-ink" aria-label={t.vipCard.title}>
      <div className="vip-tint flex items-start justify-between gap-3 px-5 pt-5 pb-4">
        <div><TierPill vip label="VIP" /><h2 className="mt-2 font-display text-[26px] leading-none font-medium">{t.vipCard.title}{n ? ` #${n}` : ""}</h2></div>
        {slip.status !== "pending" ? <ResultBadge state={slip.status} /> : <span className="pt-1 text-[12px] text-vsub">{t.slip.posted(timeHM(slip.publishedAt))}</span>}
      </div>
      <ul>{slip.picks.map((p) => <PickRow key={p.id} p={p} showResult={p.state !== "pending"} />)}</ul>
      <TicketStub dark count={slip.picks.length} total={totalOdds(slip.picks)} copyText={slipText(slip, lang)} />
    </section>
  );
}

/** Shown on the home page when there is no VIP slip to tease, so VIP is always one tap away. */
export function VipPromo({ isVip }: { isVip: boolean }) {
  const t = useT();
  if (isVip) {
    return (
      <p className="forest flex items-center gap-3 rounded-[24px] px-5 py-4 text-sm leading-snug text-white/85">
        <TierPill vip label="VIP" /> {t.home.vipWaiting}
      </p>
    );
  }
  return (
    <section className="forest relative overflow-hidden rounded-[24px] p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1 rounded-full bg-tag px-2.5 py-1 text-[11px] font-semibold text-tag-ink">★ VIP</span>
        <GemChip />
      </div>
      <h2 className="mt-2 font-display text-[26px] leading-[1.1]">{t.home.vipPromoTitle}</h2>
      <p className="mt-1.5 max-w-[34ch] text-sm leading-snug text-vsub">{t.home.vipPromoBody(fromPrice())}</p>
      <Link href="/vip" className="press mt-4 flex h-12 items-center justify-center gap-1.5 rounded-full btn-gold text-[15px] font-semibold">
        {t.home.vipPromoCta} <span aria-hidden>→</span>
      </Link>
    </section>
  );
}
