import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { CopyButton } from "@/components/CopyButton";
import { requireUser } from "@/lib/auth";
import { BUSINESS_NAME, LIPA_NAMBA, PLANS, isPlanId } from "@/lib/config";
import { tzs } from "@/lib/format";
import { PayForm } from "./PayForm";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.pay };
}

export default async function Pay({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const sp = await searchParams;
  const planId = isPlanId(sp.plan) ? sp.plan : "mwezi";
  await requireUser(`/lipa?plan=${planId}`);
  const plan = PLANS[planId];
  const t = await getT();

  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/vip" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-xl bg-white/10"><BackIcon size={20} /></Link>
          <div>
            <p className="text-xs font-semibold text-on-field-2">{t.pay.lastStep}</p>
            <h1 className="font-display text-[22px] font-extrabold">{t.pay.title}</h1>
          </div>
        </div>
      </AppHeader>

      <main className="mx-auto flex max-w-md lg:max-w-xl lg:pt-8 flex-col gap-3.5 px-3.5 pt-4">
        <div className="flex items-center justify-between rounded-[14px] border border-gold-foil/40 bg-vip-ink px-3.5 py-3 text-white">
          <span className="flex items-center gap-2">
            <span className="rounded-md bg-gradient-to-b from-[#FFE27A] to-gold px-2 py-1 text-[11px] font-extrabold text-vip">VIP</span>
            <span className="font-bold">{t.plans[planId].name} · {t.pay.days(plan.days)}</span>
          </span>
          <span className="font-display text-2xl font-extrabold text-accent">{tzs(plan.priceTzs)}</span>
        </div>
        <Link href="/vip" className="-mt-1 text-right text-xs font-bold text-pitch">{t.pay.changePass}</Link>

        <section className="flex flex-col gap-3 rounded-2xl bg-card p-4">
          <h2 className="text-[13px] font-bold text-ink-2">{t.pay.step1}</h2>
          <div className="flex items-center gap-2.5 rounded-xl border-[1.5px] border-dashed border-pitch bg-[#F3F6F4] p-3">
            <div className="flex-1">
              <p className="text-[11px] text-muted">Lipa Namba · {BUSINESS_NAME}</p>
              <p className="font-display text-3xl font-extrabold tracking-wide">{LIPA_NAMBA}</p>
            </div>
            <CopyButton text={LIPA_NAMBA.replace(/\D/g, "") || LIPA_NAMBA} label={t.slip.copyShort} />
          </div>
          <div className="flex justify-between text-sm"><span className="text-muted">{t.pay.amount}</span><strong>{tzs(plan.priceTzs)}</strong></div>
          <ol className="list-decimal space-y-1 pl-5 text-[13px] text-ink-2">
            <li>{t.pay.stepOpen}</li>
            <li>{t.pay.stepChooseA} <strong>Lipa kwa simu</strong>{t.pay.stepChooseB}</li>
            <li>{t.pay.stepCheckA} <strong>{BUSINESS_NAME}</strong>{t.pay.stepCheckB}</li>
          </ol>
        </section>

        <PayForm plan={planId} />
        <p className="text-center text-xs text-muted">{t.pay.comingSoon}</p>
      </main>
    </>
  );
}
