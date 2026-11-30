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
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <h1 className="mr-auto font-display text-[clamp(22px,7.5vw,28px)] font-extrabold tracking-wide whitespace-nowrap">
            PONDI<span className="text-accent">FAZA</span>
          </h1>
          <LangSwitch />
          {user ? (
            <Link href="/akaunti" className="press flex h-11 max-w-[30vw] flex-none items-center truncate rounded-xl bg-white/10 px-3 text-sm font-bold whitespace-nowrap sm:px-4">
              {vipEnd ? "VIP ✓" : user.name.split(" ")[0]}
            </Link>
          ) : (
            <Link href="/jisajili" className="press flex h-11 flex-none items-center rounded-xl bg-accent px-3 text-sm font-extrabold whitespace-nowrap text-ink sm:px-4">
              {t.common.signup}
            </Link>
          )}
        </div>
        <nav className="mt-3 mb-3.5 flex rounded-2xl bg-white/10 p-1 lg:mt-0 lg:mb-0 lg:max-w-md" aria-label={t.home.daysAria}>
          {DAYS.map((x) => {
            const on = x.key === day.key;
            return (
              <Link
                key={x.key}
                href={x.key === "leo" ? "/" : `/?d=${x.key}`}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`press flex min-h-11 flex-1 items-center justify-center rounded-xl text-[15px] font-bold ${
                  on ? "bg-white text-ink" : "text-on-field-2"
                }`}
              >
                {t.home.days[x.key]}
              </Link>
            );
          })}
        </nav>
      </AppHeader>

      <main className="mx-auto flex max-w-md flex-col gap-4 px-3 pt-4 lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-6 lg:px-8 lg:pt-6">
        <div className="flex flex-col gap-4">
        <p className="px-1 text-sm font-semibold text-on-field-2">{dayLabel(date, lang)}</p>

        {day.key === "leo" && (
          <NextKickoff
            kickoffs={[...(free?.picks ?? []), ...(vip?.picks ?? [])].filter((p) => p.state === "pending").map((p) => p.kickoffAt)}
          />
        )}

        {free ? (
          <SlipCard slip={free} label={t.home.slipTitle[day.key]} />
        ) : (
          <Empty dayKey={day.key} t={t} />
        )}
        </div>

        <div className="flex flex-col gap-4 lg:pt-9">

        {vip ? <VipCard view={vipView(vip, Boolean(vipEnd))} /> : day.key !== "jana" && <VipPromo isVip={Boolean(vipEnd)} />}

        {day.key === "leo" && <RecordStrip r={record(last30)} />}
        </div>

        <p className="px-2 pb-2 text-center text-xs leading-relaxed text-on-field-2 lg:col-span-2">
          {t.home.disclaimer}{" "}
          <Link href="/jinsi" className="tap font-bold text-on-field underline underline-offset-2">{t.home.howLink}</Link>
        </p>
      </main>
    </>
  );
}

// A dead end still leads somewhere (Glide rule 6).
function Empty({ dayKey, t }: { dayKey: "jana" | "leo" | "kesho"; t: (typeof dict)["sw"] }) {
  const copy =
    dayKey === "leo" ? { title: t.home.emptyTodayTitle, body: t.home.emptyTodayBody }
    : dayKey === "kesho" ? { title: t.home.emptyTomorrowTitle, body: t.home.emptyTomorrowBody }
    : { title: t.home.emptyTitle, body: t.home.emptyBody };
  return (
    <section className="ticket-ghost flex flex-col items-start gap-3 px-5 py-6">
      <span className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => <span key={i} className="h-2 w-8 rounded-full bg-white/15" />)}
      </span>
      <h2 className="font-display text-[28px] leading-none font-extrabold text-white">{copy.title}</h2>
      <p className="text-[15px] leading-snug text-on-field-2">{copy.body}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {dayKey !== "leo" && (
          <Link href="/" className="press flex h-12 items-center rounded-xl bg-white px-4 text-[15px] font-extrabold text-ink">{t.home.todaySlip}</Link>
        )}
        <Link href="/matokeo" className="press flex h-12 items-center rounded-xl bg-white/10 px-4 text-[15px] font-bold text-white">{t.home.allResults}</Link>
      </div>
    </section>
  );
}
