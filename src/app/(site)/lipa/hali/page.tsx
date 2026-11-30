import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { CheckIcon, ClockIcon } from "@/components/icons";
import { requireUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { longDate } from "@/lib/format";
import { SUPPORT_WHATSAPP } from "@/lib/config";
import { AutoRefresh } from "./AutoRefresh";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.payStatus };
}

export default async function PaymentStatus() {
  const user = await requireUser("/lipa/hali");
  const lang = await getLang();
  const t = dict[lang];
  const [payment, vipEnd] = await Promise.all([getStore().latestPayment(user.id), vipUntil(user)]);

  return (
    <>
      <AppHeader sticky={false}>
        <h1 className="pb-4 font-display text-2xl font-medium">{t.payStatus.title}</h1>
      </AppHeader>
      <main className="mx-auto flex max-w-3xl lg:max-w-xl lg:pt-8 flex-col items-center gap-3 px-3 pt-8 text-center">
        {!payment && (
          <>
            <p className="text-sm text-ink-2">{t.payStatus.none}</p>
            <Link href="/vip" className="press rounded-full bg-accent px-6 py-4 font-semibold text-on-accent">{t.payStatus.choosePass}</Link>
          </>
        )}

        {payment?.status === "pending" && (
          <>
            {/* Waiting should say something and keep checking by itself (Glide: never wait in silence). */}
            <AutoRefresh seconds={20} />
            <span className="flex size-[84px] items-center justify-center rounded-full bg-tag text-tag-ink"><ClockIcon size={40} /></span>
            <h2 className="font-display text-3xl font-medium">{t.payStatus.checking}</h2>
            <p className="max-w-[300px] text-sm leading-relaxed text-ink-2">
              {t.payStatus.pendingA} <strong>{payment.reference}</strong>{t.payStatus.pendingB(t.plans[payment.plan].name)}
            </p>
          </>
        )}

        {payment?.status === "paid" && vipEnd && (
          <>
            <span className="flex size-[84px] items-center justify-center rounded-full bg-won-soft text-won"><CheckIcon size={40} /></span>
            <h2 className="font-display text-3xl font-medium">{t.payStatus.welcome(user.name.split(" ")[0].toUpperCase())}</h2>
            <div className="flex w-full justify-between card px-3.5 py-3 text-sm">
              <span className="text-muted">{t.payStatus.activeUntil}</span><strong>{longDate(vipEnd, lang)}</strong>
            </div>
            <Link href="/" className="press flex h-[54px] w-full items-center justify-center rounded-full border border-line bg-white font-semibold text-ink">
              {t.payStatus.seeToday}
            </Link>
          </>
        )}

        {payment?.status === "rejected" && (
          <>
            <h2 className="font-display text-3xl font-medium text-lost">{t.payStatus.rejectedTitle}</h2>
            <p className="max-w-[300px] text-sm text-ink-2">
              {t.payStatus.rejectedA} <strong>{payment.reference}</strong>: {payment.note || t.payStatus.rejectedDefault}
            </p>
            <Link href={`/lipa?plan=${payment.plan}`} className="press flex h-[54px] w-full items-center justify-center rounded-full bg-accent font-semibold text-on-accent">
              {t.payStatus.retry}
            </Link>
          </>
        )}

        {SUPPORT_WHATSAPP && (
          <a href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}`} className="mt-2 text-[13px] font-semibold text-pitch">
            {t.payStatus.help}
          </a>
        )}
      </main>
    </>
  );
}
