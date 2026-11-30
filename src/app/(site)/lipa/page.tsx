import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { PLANS, SUPPORT_WHATSAPP, isPlanId } from "@/lib/config";
import { activePayMethods } from "@/lib/payMethods";
import { tzs } from "@/lib/format";
import { PayForm } from "./PayForm";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.pay };
}

export default async function Pay({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const sp = await searchParams;
  const planId = isPlanId(sp.plan) ? sp.plan : "mwezi";
  const user = await requireUser(`/lipa?plan=${planId}`);
  const methods = await activePayMethods();
  const plan = PLANS[planId];
  const t = await getT();

  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/vip" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-full soft-btn"><BackIcon size={20} /></Link>
          <div>
            <p className="text-xs font-semibold text-on-field-2">{t.pay.lastStep}</p>
            <h1 className="font-display text-[22px] font-medium">{t.pay.title}</h1>
          </div>
        </div>
      </AppHeader>

      <main className="mx-auto flex max-w-3xl lg:max-w-xl lg:pt-8 flex-col gap-3.5 px-3 pt-4">
        <div className="flex items-center justify-between forest rounded-[24px] px-4 py-3.5">
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-gem-soft px-2.5 py-1 text-[11px] font-semibold text-gem">VIP</span>
            <span className="font-semibold">{t.plans[planId].name} · {t.pay.days(plan.days)}</span>
          </span>
          <span className="font-display text-2xl text-gem tabular-nums">{tzs(plan.priceTzs)}</span>
        </div>
        <Link href="/vip" className="-mt-1 text-right text-xs font-semibold text-pitch">{t.pay.changePass}</Link>

        {methods.length ? (
          <PayForm plan={planId} amount={tzs(plan.priceTzs)} methods={methods} defaultPayer={user.phone.replace(/^\+255/, "0")} />
        ) : (
          <section className="flex flex-col items-center gap-3 card p-6 text-center">
            <p className="text-sm text-ink-2">{t.pay.notReady}</p>
            {SUPPORT_WHATSAPP && (
              <a href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}`} className="text-[13px] font-semibold text-pitch">{t.payStatus.help}</a>
            )}
          </section>
        )}
      </main>
    </>
  );
}
