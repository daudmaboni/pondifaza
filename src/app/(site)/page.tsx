import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { SlipCard } from "@/components/Slip";
import { VipCard } from "@/components/VipCard";
import { RecordStrip } from "@/components/RecordStrip";
import { currentUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { addDays, dayLabel, tzDate } from "@/lib/format";
import { record, vipView } from "@/lib/views";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { LangSwitch } from "@/components/LangSwitch";

export const dynamic = "force-dynamic";

const DAYS = [
  { key: "jana", offset: -1 },
  { key: "leo", offset: 0 },
  { key: "kesho", offset: 1 },
] as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const day = DAYS.find((x) => x.key === d) ?? DAYS[1];
  const today = tzDate();
  const date = addDays(today, day.offset);
  const store = getStore();
  const user = await currentUser();
  const lang = await getLang();
  const t = dict[lang];

  const [free, vip, vipEnd, last30] = await Promise.all([
    store.getSlip(date, "free"),
    store.getSlip(date, "vip"),
    vipUntil(user),
    store.listSlips({ tier: "free", from: addDays(today, -30), to: addDays(today, -1) }),
  ]);

  return (
    <>
      <AppHeader langSwitch={false}>
        <div className="flex items-center justify-between gap-2">
          <h1 className="mr-auto font-display text-[clamp(22px,7.5vw,28px)] font-extrabold tracking-wide whitespace-nowrap">
            PONDI<span className="text-accent">FAZA</span>
          </h1>
          <LangSwitch />
          {user ? (
            <Link href="/akaunti" className="press flex h-11 max-w-[30vw] flex-none items-center truncate rounded-xl bg-pitch-2 px-3 text-sm font-bold whitespace-nowrap sm:px-4">
              {vipEnd ? "VIP ✓" : user.name.split(" ")[0]}
            </Link>
          ) : (
            <Link href="/jisajili" className="press flex h-11 flex-none items-center rounded-xl bg-accent px-3 text-sm font-extrabold whitespace-nowrap text-ink sm:px-4">
              {t.common.signup}
            </Link>
          )}
        </div>
        <nav className="mt-3 flex" aria-label={t.home.daysAria}>
          {DAYS.map((x) => {
            const on = x.key === day.key;
            return (
              <Link
                key={x.key}
                href={x.key === "leo" ? "/" : `/?d=${x.key}`}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-11 flex-1 items-center justify-center text-sm font-bold ${
                  on ? "text-accent shadow-[inset_0_-3px_0_var(--color-accent)]" : "text-pitch-ink"
                }`}
              >
                {t.home.days[x.key]}
              </Link>
            );
          })}
        </nav>
      </AppHeader>

      <main className="mx-auto flex max-w-md flex-col gap-3 px-3 pt-3.5">
        <p className="px-1 text-xs font-semibold text-muted">{dayLabel(date, lang)}</p>

        {day.key === "leo" && <RecordStrip r={record(last30)} />}

        {free ? (
          <SlipCard slip={free} label={t.home.slipTitle[day.key]} />
        ) : (
          <Empty dayKey={day.key} t={t} />
        )}

        {vip && <VipCard view={vipView(vip, Boolean(vipEnd))} />}

        <p className="px-2 text-center text-[11px] leading-relaxed text-muted">
          {t.home.disclaimer}{" "}
          <Link href="/jinsi" className="tap font-bold text-pitch underline">{t.home.howLink}</Link>
        </p>
      </main>
    </>
  );
}

// A dead end still leads somewhere (Glide rule 6).
function Empty({ dayKey, t }: { dayKey: string; t: (typeof dict)["sw"] }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl bg-card px-5 py-8 text-center">
      <h2 className="font-display text-2xl font-extrabold">
        {dayKey === "kesho" ? t.home.emptyTomorrowTitle : t.home.emptyTitle}
      </h2>
      <p className="text-sm text-ink-2">
        {dayKey === "kesho" ? t.home.emptyTomorrowBody : t.home.emptyBody}
      </p>
      <div className="flex gap-2">
        <Link href="/" className="press rounded-xl bg-accent px-4 py-3 text-sm font-extrabold">{t.home.todaySlip}</Link>
        <Link href="/matokeo" className="press rounded-xl bg-ground px-4 py-3 text-sm font-bold">{t.home.allResults}</Link>
      </div>
    </section>
  );
}
