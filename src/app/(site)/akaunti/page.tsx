import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { currentUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { daysUntil, longDate, maskPhone, tzs } from "@/lib/format";
import { PLANS } from "@/lib/config";
import { LogoutButton } from "./LogoutButton";

export const metadata: Metadata = { title: "Akaunti" };

export default async function Account() {
  const user = await currentUser();
  if (!user) {
    return (
      <>
        <AppHeader sticky={false}><h1 className="pb-4 font-display text-2xl font-extrabold">AKAUNTI</h1></AppHeader>
        <main className="mx-auto flex max-w-md flex-col gap-3 px-4 pt-6 text-center">
          <p className="text-sm text-ink-2">Jisajili bure kwa jina na namba ya simu ili kujiunga na VIP.</p>
          <Link href="/jisajili" className="press flex h-[54px] items-center justify-center rounded-2xl bg-accent font-extrabold">Jisajili bure</Link>
          <Link href="/ingia" className="press flex h-[54px] items-center justify-center rounded-2xl bg-card font-bold">Nina akaunti · Ingia</Link>
        </main>
      </>
    );
  }

  const [vipEnd, last] = await Promise.all([vipUntil(user), getStore().latestPayment(user.id)]);
  const daysLeft = vipEnd ? daysUntil(vipEnd) : 0;

  return (
    <>
      <AppHeader sticky={false}><h1 className="pb-4 font-display text-2xl font-extrabold">AKAUNTI</h1></AppHeader>
      <main className="mx-auto flex max-w-md flex-col gap-3 px-3.5 pt-4">
        <section className="rounded-2xl bg-card p-4">
          <p className="text-lg font-bold">{user.name}</p>
          <p className="text-sm text-muted">{maskPhone(user.phone)}</p>
        </section>

        <section className={`rounded-2xl p-4 ${vipEnd ? "bg-vip text-white" : "bg-card"}`}>
          <p className={`text-xs font-bold ${vipEnd ? "text-accent" : "text-muted"}`}>VIP</p>
          {vipEnd ? (
            <>
              <p className="font-display text-3xl font-extrabold">INATUMIKA</p>
              <p className="text-sm text-[#D8D2BE]">Mpaka {longDate(vipEnd)} · siku {daysLeft} zimebaki</p>
              {daysLeft <= 3 && (
                <Link href="/vip" className="press mt-3 flex h-12 items-center justify-center rounded-xl bg-accent font-extrabold text-vip">
                  Ongeza siku
                </Link>
              )}
            </>
          ) : (
            <>
              <p className="font-display text-2xl font-extrabold">HUNA VIP</p>
              <Link href="/vip" className="press mt-3 flex h-12 items-center justify-center rounded-xl bg-accent font-extrabold">
                Jiunge na VIP
              </Link>
            </>
          )}
        </section>

        {last && (
          <Link href="/lipa/hali" className="press flex items-center justify-between rounded-2xl bg-card p-4 text-sm">
            <span>
              <span className="block font-bold">Malipo ya mwisho</span>
              <span className="text-muted">{PLANS[last.plan].name} · {tzs(last.amountTzs)} · {last.reference}</span>
            </span>
            <span className={`rounded-lg px-2 py-1 text-xs font-extrabold ${
              last.status === "paid" ? "bg-won-soft text-won" : last.status === "rejected" ? "bg-lost-soft text-lost" : "bg-[#FFF4C2] text-[#8a6700]"
            }`}>
              {last.status === "paid" ? "Imelipwa" : last.status === "rejected" ? "Imekataliwa" : "Inasubiri"}
            </span>
          </Link>
        )}

        <nav className="flex flex-col overflow-hidden rounded-2xl bg-card text-sm font-semibold">
          <Link href="/jinsi" className="press border-b border-line px-4 py-4">Jinsi matokeo yanavyowekwa</Link>
          <Link href="/jisajili?mode=reset" className="press border-b border-line px-4 py-4">Badilisha PIN</Link>
          {user.isAdmin && <Link href="/admin" className="press px-4 py-4 text-pitch">Admin panel →</Link>}
        </nav>

        <LogoutButton />
        <p className="text-center text-[11px] text-muted">18+ tu. Cheza kwa kiasi unachoweza kupoteza.</p>
      </main>
    </>
  );
}
