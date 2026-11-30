import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon, CheckIcon } from "@/components/icons";
import { getStore } from "@/lib/store";
import { addDays, longDate, tzDate } from "@/lib/format";
import { PLANS } from "@/lib/config";
import { record, winRate } from "@/lib/views";
import { totalOdds } from "@/lib/settle";
import { currentUser, vipUntil } from "@/lib/auth";
import { PlanPicker } from "./PlanPicker";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";

export const metadata: Metadata = { title: "VIP" };

const fmt = (n: number) => `TSh ${n.toLocaleString("en-US")}`;

export default async function VipPage() {
  const today = tzDate();
  const lang = await getLang();
  const t = dict[lang];
  const [slips, user] = await Promise.all([
    getStore().listSlips({ tier: "vip", from: addDays(today, -30), to: addDays(today, -1) }),
    currentUser(),
  ]);
  const vipEnd = await vipUntil(user);
  const r = record(slips);
  const settled = slips.filter((s) => s.status !== "pending");
  const avgOdds = settled.length ? settled.reduce((a, s) => a + totalOdds(s.picks), 0) / settled.length : 0;
  const weekly4 = PLANS.wiki.priceTzs * (30 / 7);
  const saving = Math.round((weekly4 - PLANS.mwezi.priceTzs) / 1000) * 1000;

  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-xl bg-white/10"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">{t.vip.title}</h1>
        </div>
      </AppHeader>

      <main className="mx-auto flex max-w-md flex-col gap-3 px-3 pt-3.5 lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-8 lg:px-8 lg:pt-6">
        <div className="flex flex-col gap-3">
        {vipEnd && (
          <p className="rounded-2xl bg-won-soft px-4 py-3 text-sm font-semibold text-won">
            {t.vip.active(longDate(vipEnd, lang))}
          </p>
        )}

        <section className="rounded-[18px] border border-gold-foil/40 bg-vip-ink p-[18px] text-white">
          <p className="text-sm font-semibold text-gold-foil">{t.vip.recordTitle}</p>
          {r.total === 0 ? (
            <p className="mt-2 text-[15px] leading-snug text-on-field">
              <strong className="font-display text-[26px] leading-tight font-extrabold text-white">{t.record.emptyTitle}</strong><br />
              {t.record.emptyBody}
            </p>
          ) : (
            <>
              <div className="mt-2 flex items-baseline gap-2.5">
                <p className="font-display text-[52px] leading-none font-extrabold">
                  {r.won}<span className="text-[32px] text-on-field-2">/{r.total}</span>
                </p>
                <p className="text-sm leading-snug text-on-field">
                  {t.vip.slipsWon(winRate(r))}<br />{t.vip.avgOdds} <strong className="text-gold-foil">{avgOdds.toFixed(2)}</strong>
                </p>
              </div>
              <div className="mt-3.5 flex h-[30px] items-end gap-[3px]" aria-hidden>
                {r.days.map((d, i) => (
                  <span
                    key={d.date}
                    className={`flex-1 rounded-sm ${d.status === "won" ? "bg-gold-foil" : d.status === "lost" ? "bg-lost" : "bg-white/25"}`}
                    style={{ height: d.status === "won" ? 16 + ((i * 7) % 14) : d.status === "lost" ? 10 : 6 }}
                  />
                ))}
              </div>
            </>
          )}
          <Link href="/matokeo?t=vip" className="-mb-3 inline-block py-3 text-sm font-bold text-accent underline underline-offset-4">
            {t.vip.seeAll}
          </Link>
        </section>
        </div>

        <div className="flex flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <PlanPicker
          plans={[
            { ...PLANS.wiki, ...t.plans.wiki, perDay: t.vip.perDay(fmt(Math.round(PLANS.wiki.priceTzs / 7))) },
            {
              ...PLANS.mwezi,
              ...t.plans.mwezi,
              perDay: t.vip.perDay(fmt(Math.round(PLANS.mwezi.priceTzs / 30))),
              saving: saving > 0 ? t.vip.save(saving.toLocaleString("en-US")) : undefined,
            },
          ]}
        />
        </div>

        <div className="flex flex-col gap-3">

        <section className="flex flex-col gap-2.5 rounded-2xl bg-card p-4">
          {t.vip.benefits.map((b) => (
            <p key={b} className="flex items-center gap-2.5 text-sm font-medium">
              <span className="flex size-[22px] flex-none items-center justify-center rounded-full bg-won-soft text-won"><CheckIcon size={13} /></span>
              {b}
            </p>
          ))}
        </section>

        <p className="flex flex-wrap justify-center gap-1.5">
          {["M-Pesa", "Mixx by Yas", "Airtel Money", "HaloPesa"].map((m) => (
            <span key={m} className="rounded-full bg-card px-2.5 py-1.5 text-[11px] font-bold text-ink-2">{m}</span>
          ))}
        </p>
        </div>
      </main>
    </>
  );
}
