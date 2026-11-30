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

export const metadata: Metadata = { title: "VIP" };

export default async function VipPage() {
  const today = tzDate();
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
          <Link href="/" aria-label="Rudi" className="press flex size-11 items-center justify-center rounded-xl bg-pitch-2"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">JIUNGE NA VIP</h1>
        </div>
      </AppHeader>

      <main className="mx-auto flex max-w-md flex-col gap-3 px-3 pt-3.5">
        {vipEnd && (
          <p className="rounded-2xl bg-won-soft px-4 py-3 text-sm font-semibold text-won">
            VIP yako inatumika mpaka {longDate(vipEnd)}. Ukinunua sasa, siku zinaongezwa baada ya hapo.
          </p>
        )}

        <section className="rounded-[18px] border border-[#3A2F0B] bg-vip p-[18px] text-white">
          <p className="text-[11px] font-extrabold tracking-widest text-accent">REKODI YA VIP · SIKU 30 · WAZI KWA WOTE</p>
          <div className="mt-2 flex items-baseline gap-2.5">
            <p className="font-display text-[52px] leading-none font-extrabold">
              {r.won}<span className="text-[32px] text-[#8C8C8C]">/{r.total}</span>
            </p>
            <p className="text-[13px] leading-snug text-[#D8D2BE]">
              mikeka imeshinda ({winRate(r)}%)<br />odds wastani <strong className="text-accent">{avgOdds.toFixed(2)}</strong>
            </p>
          </div>
          <div className="mt-3.5 flex h-[30px] items-end gap-[3px]" aria-hidden>
            {r.days.map((d, i) => (
              <span
                key={d.date}
                className={`flex-1 rounded-sm ${d.status === "won" ? "bg-accent" : d.status === "lost" ? "bg-lost" : "bg-[#5A5A5A]"}`}
                style={{ height: d.status === "won" ? 16 + ((i * 7) % 14) : d.status === "lost" ? 10 : 6 }}
              />
            ))}
          </div>
          <Link href="/matokeo?t=vip" className="-mb-3 inline-block py-3 text-[13px] font-bold text-accent">
            Ona kila mkeka wa VIP uliopita →
          </Link>
        </section>

        <PlanPicker
          plans={[
            { ...PLANS.wiki, perDay: `TSh ${Math.round(PLANS.wiki.priceTzs / 7).toLocaleString("en-US")} kwa siku` },
            {
              ...PLANS.mwezi,
              perDay: `TSh ${Math.round(PLANS.mwezi.priceTzs / 30).toLocaleString("en-US")} kwa siku`,
              saving: saving > 0 ? `OKOA ${saving.toLocaleString("en-US")}` : undefined,
            },
          ]}
        />

        <section className="flex flex-col gap-2.5 rounded-2xl bg-card p-4">
          {[
            "Mkeka wa VIP kila siku, odds za juu",
            "Unawekwa asubuhi, kabla ya mechi ya kwanza",
            "Matokeo yanajiandika yenyewe kutoka kwenye live scores",
            "Hakuna malipo ya kujirudia: pasi ikiisha, unaamua",
          ].map((t) => (
            <p key={t} className="flex items-center gap-2.5 text-sm font-medium">
              <span className="flex size-[22px] flex-none items-center justify-center rounded-full bg-won-soft text-won"><CheckIcon size={13} /></span>
              {t}
            </p>
          ))}
        </section>

        <p className="flex flex-wrap justify-center gap-1.5">
          {["M-Pesa", "Mixx by Yas", "Airtel Money", "HaloPesa"].map((m) => (
            <span key={m} className="rounded-full bg-card px-2.5 py-1.5 text-[11px] font-bold text-ink-2">{m}</span>
          ))}
        </p>
      </main>
    </>
  );
}
