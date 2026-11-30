"use client";

import Link from "next/link";
import { useLang, useT } from "./LangProvider";
import type { VipView } from "@/lib/views";
import { odds, timeHM } from "@/lib/format";
import { totalOdds } from "@/lib/settle";
import { PLANS } from "@/lib/config";
import { LockIcon } from "./icons";
import { PickRow, TicketStub, TierPill, slipText } from "./Slip";
import { ResultBadge } from "./ResultBadge";

const fromPrice = () => `TSh ${PLANS.wiki.priceTzs.toLocaleString("en-US")}`;

/** The VIP slip: a forest-green card. Locked picks show only league and time. */
export function VipCard({ view }: { view: VipView }) {
  const t = useT();
  const lang = useLang();
  if (view.kind === "teaser") {
    return (
      <section className="forest reveal overflow-hidden rounded-[20px]" aria-label={t.vipCard.title}>
        <div className="px-5 pt-5 pb-4">
          <TierPill vip label="VIP" />
          <h2 className="mt-2 font-display text-[26px] leading-none font-medium">{t.vipCard.title}</h2>
          <ul className="mt-4 flex flex-col gap-1.5">
            {view.rows.map((r, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-3">
                <LockIcon size={15} className="flex-none text-mint" />
                <span className="min-w-0 flex-1 truncate text-sm text-on-field">{r.league}</span>
                <span className="flex-none text-sm tabular-nums text-on-field-2">{timeHM(r.kickoffAt)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3 border-t border-white/[0.08] px-5 pt-4 pb-5">
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] text-on-field-2">{t.slip.totalOdds(view.legs)}</span>
            <span className="font-display text-[40px] leading-none font-medium tabular-nums">{odds(view.totalOdds)}</span>
          </div>
          <Link href="/vip" className="press flex h-[52px] items-center justify-center rounded-full bg-mint text-[15px] font-semibold text-forest">
            {t.vipCard.unlock(fromPrice())}
          </Link>
        </div>
      </section>
    );
  }

  const { slip } = view;
  return (
    <section className="card reveal overflow-hidden text-ink" aria-label={t.vipCard.title}>
      <div className="forest flex items-start justify-between gap-3 px-5 pt-5 pb-4">
        <div><TierPill vip label="VIP" /><h2 className="mt-2 font-display text-[26px] leading-none font-medium">{t.vipCard.title}</h2></div>
        {slip.status !== "pending" ? <ResultBadge state={slip.status} /> : <span className="pt-1 text-[12px] text-on-field-2">{t.slip.posted(timeHM(slip.publishedAt))}</span>}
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
      <p className="forest flex items-center gap-3 rounded-[20px] px-5 py-4 text-sm leading-snug text-on-field">
        <TierPill vip label="VIP" /> {t.home.vipWaiting}
      </p>
    );
  }
  return (
    <section className="glow relative overflow-hidden rounded-[20px] p-5">
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-white/15 blur-2xl" />
      <span className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">VIP</span>
      <h2 className="mt-3 font-display text-[24px] leading-[1.1] font-medium">{t.home.vipPromoTitle}</h2>
      <p className="mt-1.5 max-w-[34ch] text-sm leading-snug text-white/80">{t.home.vipPromoBody(fromPrice())}</p>
      <Link href="/vip" className="press mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-[15px] font-semibold text-ink">
        {t.home.vipPromoCta} <span aria-hidden>→</span>
      </Link>
    </section>
  );
}
