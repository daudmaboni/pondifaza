import Link from "next/link";
import { TabHeader } from "@/components/AppHeader";
import { SlipCard } from "@/components/Slip";
import { VipCard, VipPromo } from "@/components/VipCard";
import { RecordStrip } from "@/components/RecordStrip";
import { currentUser, vipUntil } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { addDays, dayLabel, tzDate } from "@/lib/format";
import { record, vipView } from "@/lib/views";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { NextKickoff } from "@/components/KickoffClock";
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
    store.getSlips(date, "free"),
    store.getSlips(date, "vip"),
    vipUntil(user),
    store.listSlips({ tier: "free", from: addDays(today, -30), to: addDays(today, -1) }),
  ]);

  // Admins see the VIP slip they posted, even without a subscription.
  const vipEntitled = Boolean(vipEnd) || Boolean(user?.isAdmin);
  // One entry per match: the same fixture on both slips is still one live game.
  const byFixture = new Map<number, { kickoffAt: string; pending: boolean }>();
  for (const p of [...free, ...vip].flatMap((s) => s.picks)) {
    const prev = byFixture.get(p.fixtureId);
    byFixture.set(p.fixtureId, { kickoffAt: p.kickoffAt, pending: (prev?.pending ?? false) || p.state === "pending" });
  }
  const matches = [...byFixture.values()];

  return (
    <LiveProvider date={date} kickoffs={matches.filter((m) => m.pending).map((m) => m.kickoffAt)}>
      <TabHeader title={<span className="capitalize">{dayLabel(date, lang)}</span>} />

      {/* Day switcher sits just under the bar, so the bar is the same height on every tab. */}
      <div className="mx-auto max-w-3xl px-3 pt-4 lg:max-w-6xl lg:px-5 lg:pt-6">
        <nav className="glass-track relative flex rounded-full p-1 lg:w-[400px]" aria-label={t.home.daysAria}>
          {/* White outlined pill that slides to the chosen day. */}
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
                  on ? "text-ink font-semibold" : "text-ink-2 hover:text-ink"
                }`}
              >
                {t.home.days[x.key]}
              </Link>
            );
          })}
        </nav>
      </div>

      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-3 pt-4 lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-6 lg:px-5 lg:pt-5">
        <div className="flex flex-col gap-4">

        {day.key === "leo" && (
          <NextKickoff
            kickoffs={matches.filter((m) => m.pending).map((m) => m.kickoffAt)}
          />
        )}

        {free.length ? (
          free.map((s, i) => (
            <SlipCard key={s.id} slip={s} label={free.length > 1 ? `${t.home.slipTitle[day.key]} #${i + 1}` : t.home.slipTitle[day.key]} />
          ))
        ) : (
          <Empty dayKey={day.key} t={t} />
        )}
        </div>

        <div className="flex flex-col gap-4">

        {vip.length
          ? vip.map((s, i) => <VipCard key={s.id} view={vipView(s, vipEntitled)} label={vip.length > 1 ? `${t.home.vipTitle[day.key]} #${i + 1}` : t.home.vipTitle[day.key]} />)
          : day.key !== "jana" && <VipPromo isVip={Boolean(vipEnd)} />}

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
          <Link href="/" className="press flex h-11 items-center rounded-full bg-accent px-5 text-[15px] font-semibold text-on-accent">{t.home.todaySlip}</Link>
        )}
        <Link href="/matokeo" className="press flex h-11 items-center gap-1.5 rounded-full soft-btn px-5 text-[15px] font-semibold">{t.home.allResults} <span aria-hidden>→</span></Link>
      </div>
    </section>
  );
}
