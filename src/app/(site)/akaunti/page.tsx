import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { currentUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { daysUntil, longDate, maskPhone, tzs } from "@/lib/format";
import { LogoutButton } from "./LogoutButton";
import { getLang, getT } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { LangSwitch } from "@/components/LangSwitch";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.account };
}

export default async function Account() {
  const user = await currentUser();
  const lang = await getLang();
  const t = dict[lang];
  const langRow = (
    <div className="flex items-center justify-between card !rounded-[20px] px-4 py-3 text-sm font-semibold">
      <span>{t.common.langSwitch} · {t.langName}</span>
      <LangSwitch tone="light" />
    </div>
  );
  if (!user) {
    return (
      <>
        <AppHeader sticky={false}><h1 className="pb-4 font-display text-2xl font-medium">{t.account.title}</h1></AppHeader>
        <main className="mx-auto flex max-w-md lg:max-w-xl lg:pt-8 flex-col gap-3 px-4 pt-6 text-center">
          <p className="text-sm text-ink-2">{t.account.guest}</p>
          <Link href="/jisajili" className="press flex h-[54px] items-center justify-center rounded-full bg-accent font-semibold text-white">{t.common.signupFree}</Link>
          <Link href="/ingia" className="press flex h-[54px] items-center justify-center card !rounded-[20px] font-semibold">{t.account.haveAccount}</Link>
          {langRow}
        </main>
      </>
    );
  }

  const [vipEnd, last] = await Promise.all([vipUntil(user), getStore().latestPayment(user.id)]);
  const daysLeft = vipEnd ? daysUntil(vipEnd) : 0;

  return (
    <>
      <AppHeader sticky={false}><h1 className="pb-4 font-display text-2xl font-medium">{t.account.title}</h1></AppHeader>
      <main className="mx-auto flex max-w-md lg:max-w-xl lg:pt-8 flex-col gap-3 px-3.5 pt-4">
        <section className="card p-5">
          <p className="text-lg font-semibold">{user.name}</p>
          <p className="text-sm text-muted">{maskPhone(user.phone)}</p>
        </section>

        <section className={`rounded-[20px] p-5 ${vipEnd ? "forest" : "card"}`}>
          <p className={`text-xs font-semibold ${vipEnd ? "text-mint" : "text-muted"}`}>VIP</p>
          {vipEnd ? (
            <>
              <p className="font-display text-3xl font-medium">{t.account.active}</p>
              <p className="text-sm text-[#D8D2BE]">{t.account.until(longDate(vipEnd, lang), daysLeft)}</p>
              {daysLeft <= 3 && (
                <Link href="/vip" className="press mt-3 flex h-12 items-center justify-center rounded-full bg-mint font-semibold text-forest">
                  {t.account.addDays}
                </Link>
              )}
            </>
          ) : (
            <>
              <p className="font-display text-2xl font-medium">{t.account.noVip}</p>
              <Link href="/vip" className="press mt-3 flex h-12 items-center justify-center rounded-full bg-accent font-semibold text-white">
                {t.account.joinVip}
              </Link>
            </>
          )}
        </section>

        {last && (
          <Link href="/lipa/hali" className="press flex items-center justify-between card p-5 text-sm">
            <span>
              <span className="block font-semibold">{t.account.lastPayment}</span>
              <span className="text-muted">{t.plans[last.plan].name} · {tzs(last.amountTzs)} · {last.reference}</span>
            </span>
            <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${
              last.status === "paid" ? "bg-won-soft text-won" : last.status === "rejected" ? "bg-lost-soft text-lost" : "bg-[#FFF4C2] text-[#8a6700]"
            }`}>
              {last.status === "paid" ? t.account.paid : last.status === "rejected" ? t.account.rejected : t.account.pending}
            </span>
          </Link>
        )}

        <nav className="flex flex-col overflow-hidden card !rounded-[20px] text-sm font-semibold">
          <Link href="/jinsi" className="press border-b border-line px-4 py-4">{t.home.howLink}</Link>
          <Link href="/jisajili?mode=reset" className="press border-b border-line px-4 py-4">{t.account.changePin}</Link>
          {user.isAdmin && <Link href="/admin" className="press px-4 py-4 text-pitch">{t.account.adminPanel}</Link>}
        </nav>

        {langRow}
        <LogoutButton />
        <p className="text-center text-[11px] text-muted">{t.common.responsible}</p>
      </main>
    </>
  );
}
