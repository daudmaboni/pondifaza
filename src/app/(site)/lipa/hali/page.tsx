import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { CheckIcon, ClockIcon } from "@/components/icons";
import { requireUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { longDate } from "@/lib/format";
import { PLANS, SUPPORT_WHATSAPP } from "@/lib/config";
import { AutoRefresh } from "./AutoRefresh";

export const metadata: Metadata = { title: "Hali ya malipo" };

export default async function PaymentStatus() {
  const user = await requireUser("/lipa/hali");
  const [payment, vipEnd] = await Promise.all([getStore().latestPayment(user.id), vipUntil(user)]);

  return (
    <>
      <AppHeader sticky={false}>
        <h1 className="pb-4 font-display text-2xl font-extrabold">HALI YA MALIPO</h1>
      </AppHeader>
      <main className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 pt-8 text-center">
        {!payment && (
          <>
            <p className="text-sm text-ink-2">Bado hujatuma malipo.</p>
            <Link href="/vip" className="press rounded-2xl bg-accent px-6 py-4 font-extrabold">Chagua pasi ya VIP</Link>
          </>
        )}

        {payment?.status === "pending" && (
          <>
            {/* Waiting should say something and keep checking by itself (Glide: never wait in silence). */}
            <AutoRefresh seconds={20} />
            <span className="flex size-[84px] items-center justify-center rounded-full bg-[#FFF4C2] text-[#B88A00]"><ClockIcon size={40} /></span>
            <h2 className="font-display text-3xl font-extrabold">TUNATHIBITISHA MALIPO</h2>
            <p className="max-w-[300px] text-sm leading-relaxed text-ink-2">
              Muamala <strong>{payment.reference}</strong> ({PLANS[payment.plan].name}) umepokelewa. VIP inafunguka mara tu tukithibitisha,
              kwa kawaida ndani ya dakika chache. Ukurasa huu unajisasisha wenyewe.
            </p>
          </>
        )}

        {payment?.status === "paid" && vipEnd && (
          <>
            <span className="flex size-[84px] items-center justify-center rounded-full bg-won-soft text-won"><CheckIcon size={40} /></span>
            <h2 className="font-display text-3xl font-extrabold">KARIBU VIP, {user.name.split(" ")[0].toUpperCase()}</h2>
            <div className="flex w-full justify-between rounded-[14px] bg-card px-3.5 py-3 text-sm">
              <span className="text-muted">VIP inatumika mpaka</span><strong>{longDate(vipEnd)}</strong>
            </div>
            <Link href="/" className="press flex h-[54px] w-full items-center justify-center rounded-2xl bg-pitch font-extrabold text-white">
              Ona mkeka wa leo
            </Link>
          </>
        )}

        {payment?.status === "rejected" && (
          <>
            <h2 className="font-display text-3xl font-extrabold text-lost">MALIPO HAYAJATHIBITISHWA</h2>
            <p className="max-w-[300px] text-sm text-ink-2">
              Muamala <strong>{payment.reference}</strong>: {payment.note || "hatukuuona kwenye malipo yetu."}
            </p>
            <Link href={`/lipa?plan=${payment.plan}`} className="press flex h-[54px] w-full items-center justify-center rounded-2xl bg-accent font-extrabold">
              Weka namba ya muamala tena
            </Link>
          </>
        )}

        {SUPPORT_WHATSAPP && (
          <a href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}`} className="mt-2 text-[13px] font-bold text-pitch">
            Msaada? Wasiliana nasi
          </a>
        )}
      </main>
    </>
  );
}
