import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { SlipCard } from "@/components/Slip";
import { VipCard, VipPromo } from "@/components/VipCard";
import { RecordStrip } from "@/components/RecordStrip";
import { currentUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { addDays, dayLabel, tzDate } from "@/lib/format";
import { record, vipView } from "@/lib/views";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { LangSwitch } from "@/components/LangSwitch";
import { NextKickoff } from "@/components/KickoffClock";
import { Logo } from "@/components/Logo";
import { LiveProvider } from "@/components/LiveScores";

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

  // Admins see the VIP slip they posted, even without a subscription.
  const vipEntitled = Boolean(vipEnd) || Boolean(user?.isAdmin);
  // One entry per match: the same fixture on both slips is still one live game.
  const byFixture = new Map<number, { kickoffAt: string; pending: boolean }>();
  for (const p of [...(free?.picks ?? []), ...(vip?.picks ?? [])]) {
    const prev = byFixture.get(p.fixtureId);
    byFixture.set(p.fixtureId, { kickoffAt: p.kickoffAt, pending: (prev?.pending ?? false) || p.state === "pending" });
  }
  const matches = [...byFixture.values()];

  return (
    <LiveProvider date={date} kickoffs={matches.filter((m) => m.pending).map((m) => m.kickoffAt)}>
      <AppHeader langSwitch={false}>
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <h1 className="mr-auto"><Logo className="text-[clamp(21px,6.6vw,25px)]" /></h1>
          <LangSwitch />
          {user ? (
            <Link href="/akaunti" className="press flex h-11 max-w-[30vw] flex-none items-center truncate rounded-full bg-white/10 px-3 text-sm font-semibold whitespace-nowrap sm:px-4">
              {vipEnd ? "VIP ✓" : user.name.split(" ")[0]}
            </Link>
          ) : (
            <Link href="/jisajili" className="press flex h-11 flex-none items-center rounded-full bg-mint px-4 text-sm font-semibold whitespace-nowrap text-forest">
              {t.common.signup}
            </Link>
          )}
        </div>
        <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div className="mt-5 min-w-0 lg:mt-0">
          <p className="text-[13px] text-on-field-2">{t.home.slipsFor}</p>
          <h2 className="mt-0.5 font-display text-[34px] leading-[1.05] font-medium tracking-[-0.02em] capitalize lg:mt-1 lg:text-[44px] lg:leading-none">{dayLabel(date, lang)}</h2>
        </div>
        <nav className="glass-track relative mt-4 mb-[18px] flex rounded-full p-1 lg:my-0 lg:w-[400px] lg:flex-none" aria-label={t.home.daysAria}>
          {/* Liquid-glass lens that slides to the chosen day. */}
          <span
            aria-hidden
            className="glass-lens absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
            style={{ transform: `translateX(${DAYS.findIndex((x) => x.key === day.key) * 100}%)` }}
          />
          {DAYS.map((x) => {
            const on = x.key === day.key;
            return (
              <Link
                key={x.key}
                href={x.key === "leo" ? "/" : `/?d=${x.key}`}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`press relative flex min-h-11 flex-1 items-center justify-center rounded-full text-[15px] font-medium transition-colors duration-300 ${
                  on ? "text-ink" : "text-on-field-2 hover:text-white"
                }`}
              >
                {t.home.days[x.key]}
              </Link>
            );
          })}
        </nav>
        </div>
      </AppHeader>

      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-5 lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-6 lg:px-8 lg:pt-8">
        <div className="flex flex-col gap-4">

        {day.key === "leo" && (
          <NextKickoff
            kickoffs={matches.filter((m) => m.pending).map((m) => m.kickoffAt)}
          />
        )}

        {free ? (
          <SlipCard slip={free} label={t.home.slipTitle[day.key]} />
        ) : (
          <Empty dayKey={day.key} t={t} />
        )}
        </div>

        <div className="flex flex-col gap-4">

        {vip ? <VipCard view={vipView(vip, vipEntitled)} /> : day.key !== "jana" && <VipPromo isVip={Boolean(vipEnd)} />}

        {day.key === "leo" && <RecordStrip r={record(last30)} />}
        </div>

        <p className="px-2 pb-2 text-center text-xs leading-relaxed text-muted lg:col-span-2">
          {t.home.disclaimer}{" "}
          <Link href="/jinsi" className="tap font-semibold text-ink underline underline-offset-2">{t.home.howLink}</Link>
        </p>
      </main>
    </LiveProvider>
  );
}

// A dead end still leads somewhere (Glide rule 6).
function Empty({ dayKey, t }: { dayKey: "jana" | "leo" | "kesho"; t: (typeof dict)["sw"] }) {
  const copy =
    dayKey === "leo" ? { title: t.home.emptyTodayTitle, body: t.home.emptyTodayBody }
    : dayKey === "kesho" ? { title: t.home.emptyTomorrowTitle, body: t.home.emptyTomorrowBody }
    : { title: t.home.emptyTitle, body: t.home.emptyBody };
  return (
    <section className="card flex flex-col items-start gap-3 p-6">
      <span aria-hidden className="glow flex size-11 items-center justify-center rounded-full">
        <span className="size-2.5 animate-pulse rounded-full bg-white" />
      </span>
      <h2 className="mt-1 font-display text-[26px] leading-[1.1] font-medium">{copy.title}</h2>
      <p className="max-w-[36ch] text-[15px] leading-snug text-muted">{copy.body}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {dayKey !== "leo" && (
          <Link href="/" className="press flex h-11 items-center rounded-full bg-accent px-5 text-[15px] font-semibold text-white">{t.home.todaySlip}</Link>
        )}
        <Link href="/matokeo" className="press flex h-11 items-center gap-1.5 rounded-full border border-line px-5 text-[15px] font-semibold text-ink">{t.home.allResults} <span aria-hidden>→</span></Link>
      </div>
    </section>
  );
}
