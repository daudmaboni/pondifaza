"use client";

import Link from "next/link";
import { useLang, useT } from "./LangProvider";
import type { VipView } from "@/lib/views";
import { odds, timeHM } from "@/lib/format";
import { totalOdds } from "@/lib/settle";
import { PLANS } from "@/lib/config";
import { LockIcon } from "./icons";
import { PickRow, TicketStub, slipText } from "./Slip";
import { ResultBadge } from "./ResultBadge";

const fromPrice = () => `TSh ${PLANS.wiki.priceTzs.toLocaleString("en-US")}`;

function Tag() {
  return <span className="text-xs font-bold text-gold-foil">VIP</span>;
}

/** The VIP slip: a dark ticket with gold print. Locked picks show only league and time. */
export function VipCard({ view }: { view: VipView }) {
  const t = useT();
  const lang = useLang();
  if (view.kind === "teaser") {
    return (
      <section className="reveal drop-shadow-[0_10px_18px_rgba(0,0,0,0.3)]" aria-label={t.vipCard.title}>
        <div className="ticket-top bg-vip-ink px-4 pt-4 pb-3 text-white">
          <Tag />
          <h2 className="font-display text-[26px] leading-none font-extrabold">{t.vipCard.title}</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {view.rows.map((r, i) => (
              <li key={i} className="flex items-center gap-2.5 rounded-xl bg-white/[0.06] px-3 py-3">
                <LockIcon size={16} className="flex-none text-gold-foil" />
                <span className="min-w-0 flex-1 truncate text-sm text-on-field">{r.league}</span>
                <span className="flex-none text-sm font-bold text-on-field-2">{timeHM(r.kickoffAt)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="ticket-stub flex flex-col gap-3 bg-vip-ink px-4 pt-4 pb-4 text-white [--tear:#2b3a30]">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold text-gold-foil">{t.slip.totalOdds(view.legs)}</span>
            <span className="font-display text-[44px] leading-none font-extrabold">{odds(view.totalOdds)}</span>
          </div>
          <Link href="/vip" className="press flex h-[52px] items-center justify-center rounded-xl bg-accent text-[16px] font-extrabold text-ink">
            {t.vipCard.unlock(fromPrice())}
          </Link>
        </div>
      </section>
    );
  }

  const { slip } = view;
  return (
    <section className="reveal text-ink drop-shadow-[0_10px_18px_rgba(0,0,0,0.3)]" aria-label={t.vipCard.title}>
      <div className="ticket-top bg-card pb-2">
        <div className="flex items-center justify-between gap-3 rounded-t-[18px] bg-vip-ink px-4 pt-4 pb-3 text-white">
          <div><Tag /><h2 className="font-display text-[26px] leading-none font-extrabold">{t.vipCard.title}</h2></div>
          {slip.status !== "pending" ? <ResultBadge state={slip.status} /> : <span className="text-xs text-on-field-2">{t.slip.posted(timeHM(slip.publishedAt))}</span>}
        </div>
        <ul>{slip.picks.map((p) => <PickRow key={p.id} p={p} showResult={p.state !== "pending"} />)}</ul>
      </div>
      <TicketStub dark count={slip.picks.length} total={totalOdds(slip.picks)} copyText={slipText(slip, lang)} />
    </section>
  );
}

/** Shown on the home page when there is no VIP slip to tease, so VIP is always one tap away. */
export function VipPromo({ isVip }: { isVip: boolean }) {
  const t = useT();
  if (isVip) {
    return (
      <p className="rounded-2xl border border-gold-foil/40 bg-vip-ink px-4 py-3.5 text-sm leading-snug text-on-field">
        <Tag /> {t.home.vipWaiting}
      </p>
    );
  }
  return (
    <section className="flex items-center gap-3 rounded-2xl border border-gold-foil/40 bg-vip-ink p-4 text-white">
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[22px] leading-tight font-extrabold">{t.home.vipPromoTitle}</h2>
        <p className="mt-0.5 text-sm leading-snug text-on-field-2">{t.home.vipPromoBody(fromPrice())}</p>
      </div>
      <Link href="/vip" className="press flex h-12 flex-none items-center rounded-xl bg-accent px-4 text-[15px] font-extrabold text-ink">
        {t.home.vipPromoCta}
      </Link>
    </section>
  );
}
