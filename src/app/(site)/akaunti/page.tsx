import Link from "next/link";
import type { Metadata } from "next";
import { TabHeader } from "@/components/AppHeader";
import { currentUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { daysUntil, longDate, maskPhone, tzs } from "@/lib/format";
import { LogoutButton } from "./LogoutButton";
import { getLang, getT } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { LangSwitch } from "@/components/LangSwitch";
import { ThemeRow } from "@/components/ThemeSwitch";
import { CheckIcon } from "@/components/icons";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.account };
}

export default async function Account() {
  const user = await currentUser();
  const lang = await getLang();
  const t = dict[lang];
  const langRow = (
    <div className="flex items-center justify-between card px-4 py-3 text-sm font-semibold">
      <span>{t.common.langSwitch} · {t.langName}</span>
      <LangSwitch tone="light" desktop />
    </div>
  );
  // On phones this is the only place for the switch (the top bar is full); computers also have it in the top bar.
  const themeRow = <ThemeRow />;
  const settingsLabel = <p className="px-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted">{t.account.settings}</p>;
  if (!user) {
    return (
      <>
        <TabHeader title={t.account.title} bare />
        <main className="mx-auto flex w-full max-w-3xl lg:max-w-xl lg:pt-8 flex-col gap-3 px-3 pt-4">
          <section className="card p-5">
            <h2 className="font-display text-2xl font-medium">{t.account.guestTitle}</h2>
            <p className="mt-1 text-sm text-ink-2">{t.account.guest}</p>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm font-medium">
              {t.account.perks.map((perk) => (
                <li key={perk} className="flex items-center gap-2.5">
                  <span className="flex size-6 flex-none items-center justify-center rounded-full bg-won-soft text-won"><CheckIcon size={14} /></span>
                  {perk}
                </li>
              ))}
            </ul>
            <Link href="/jisajili" className="press mt-5 flex h-[54px] items-center justify-center rounded-full bg-accent font-semibold text-on-accent">{t.common.signupFree}</Link>
            <Link href="/ingia" className="press mt-2 flex h-[54px] items-center justify-center rounded-full bg-ground font-semibold">{t.account.haveAccount}</Link>
          </section>
          {settingsLabel}
          {langRow}
          {themeRow}
          <p className="pt-2 text-center text-[11px] text-muted">{t.common.responsible}</p>
        </main>
      </>
    );
  }

  const [vipEnd, last] = await Promise.all([vipUntil(user), getStore().latestPayment(user.id)]);
  const daysLeft = vipEnd ? daysUntil(vipEnd) : 0;

  return (
    <>
      <TabHeader title={t.account.title} bare />
      <main className="mx-auto flex max-w-3xl lg:max-w-xl lg:pt-8 flex-col gap-3 px-3 pt-4">
        <section className="card p-5">
          <p className="text-lg font-semibold">{user.name}</p>
          <p className="text-sm text-muted">{maskPhone(user.phone)}</p>
        </section>

        <section className={`rounded-[24px] p-5 ${vipEnd ? "forest" : "card"}`}>
          <p className={`text-xs font-semibold ${vipEnd ? "text-gem" : "text-muted"}`}>VIP</p>
          {vipEnd ? (
            <>
              <p className="font-display text-3xl font-medium">{t.account.active}</p>
              <p className="text-sm text-vsub">{t.account.until(longDate(vipEnd, lang), daysLeft)}</p>
              {daysLeft <= 3 && (
                <Link href="/vip" className="press mt-3 flex h-12 items-center justify-center rounded-full btn-gold font-semibold">
                  {t.account.addDays}
                </Link>
              )}
            </>
          ) : (
            <>
              <p className="font-display text-2xl font-medium">{t.account.noVip}</p>
              <Link href="/vip" className="press mt-3 flex h-12 items-center justify-center rounded-full bg-accent font-semibold text-on-accent">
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
              last.status === "paid" ? "bg-won-soft text-won" : last.status === "rejected" ? "bg-lost-soft text-lost" : "bg-tag text-tag-ink"
            }`}>
              {last.status === "paid" ? t.account.paid : last.status === "rejected" ? t.account.rejected : t.account.pending}
            </span>
          </Link>
        )}

        <nav className="flex flex-col overflow-hidden card text-sm font-semibold">
          <Link href="/jinsi" className="press border-b border-line px-4 py-4">{t.home.howLink}</Link>
          <Link href="/jisajili?mode=reset" className="press border-b border-line px-4 py-4">{t.account.changePin}</Link>
          {user.isAdmin && <Link href="/admin" className="press px-4 py-4 text-pitch">{t.account.adminPanel}</Link>}
        </nav>

        {settingsLabel}
        {langRow}
        {themeRow}
        <LogoutButton />
        <p className="text-center text-[11px] text-muted">{t.common.responsible}</p>
      </main>
    </>
  );
}
