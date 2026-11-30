import Link from "next/link";
import { getStore } from "@/lib/store";
import { addDays, dayLabel, tzDate, tzs } from "@/lib/format";
import { record, winRate } from "@/lib/views";
import { usingSampleFootballData } from "@/lib/football";
import { smsConfigured } from "@/lib/sms";
import { DEMO_MODE, LIPA_NAMBA } from "@/lib/config";
import { SettleButton } from "./SettleButton";
import { AdminTitle, tagCls } from "./ui";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const store = getStore();
  const today = tzDate();
  const [s, free, vip, todayFree, todayVip] = await Promise.all([
    store.stats(today),
    store.listSlips({ tier: "free", from: addDays(today, -30), to: addDays(today, -1) }),
    store.listSlips({ tier: "vip", from: addDays(today, -30), to: addDays(today, -1) }),
    store.getSlips(today, "free"),
    store.getSlips(today, "vip"),
  ]);

  const cards: { label: string; value: string; tone?: string }[] = [
    { label: "Mapato leo", value: tzs(s.revenueToday) },
    { label: "Wapya siku 7", value: String(s.newUsers7d) },
    { label: "Ushindi Bure · siku 30", value: `${winRate(record(free))}%`, tone: "text-won" },
    { label: "Ushindi VIP · siku 30", value: `${winRate(record(vip))}%`, tone: "text-won" },
  ];

  const setup = [
    { ok: !DEMO_MODE, text: "Supabase (database)" },
    { ok: !usingSampleFootballData, text: "API-Football key (live scores)" },
    { ok: smsConfigured, text: "Beem SMS (code za kuingia)" },
    { ok: !LIPA_NAMBA.startsWith("["), text: "Lipa Namba" },
  ];

  return (
    <div className="flex flex-col gap-3">
      <AdminTitle eyebrow={dayLabel(today)} title="Dashibodi" />

      <section className="forest rounded-[24px] p-5">
        <p className="text-xs font-semibold text-gem">Mapato mwezi huu</p>
        <p className="font-display text-[40px] leading-tight tabular-nums">{tzs(s.revenueMonth)}</p>
        <p className="text-sm text-vsub">Leo: <span className="font-semibold text-white">{tzs(s.revenueToday)}</span> · VIP hai: <span className="font-semibold text-white">{s.activeVip}</span></p>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-xs font-semibold text-muted">{c.label}</p>
            <p className={`font-display text-[28px] tabular-nums ${c.tone ?? ""}`}>{c.value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <Todo href="/admin/malipo" n={s.pendingPayments} label="malipo yanasubiri kuthibitishwa" done="Hakuna malipo yanayosubiri" />
        <Todo href="/admin/matokeo" n={s.flaggedPicks} label="mechi zinahitaji uamuzi" done="Hakuna mechi ya kuamua" />
        <Todo href="/admin/mkeka" n={todayFree.length ? 0 : 1} label="Mkeka wa bure wa leo haujawekwa" done={`Mikeka ya bure leo: ${todayFree.length}`} />
        <Todo href="/admin/mkeka" n={todayVip.length ? 0 : 1} label="Mkeka wa VIP wa leo haujawekwa" done={`Mikeka ya VIP leo: ${todayVip.length}`} />
      </section>

      <section className="card p-5">
        <h2 className="font-display text-xl">Matokeo ya mechi</h2>
        <p className="mb-4 text-sm text-muted">Yanajiendesha kila dakika 15 kupitia cron. Bonyeza kama unataka kuangalia sasa hivi.</p>
        <SettleButton />
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-2 font-display text-xl">Mipangilio</h2>
        <ul className="text-sm">
          {setup.map((x) => (
            <li key={x.text} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5">
              <span className="font-semibold">{x.text}</span>
              <span className={x.ok ? "rounded-full bg-won-soft px-2.5 py-0.5 text-xs font-semibold text-won" : tagCls}>
                {x.ok ? "Tayari" : "Bado"}
              </span>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-3 text-xs text-muted">Weka keys kwenye .env (angalia README).</p>
      </section>
    </div>
  );
}

function Todo({ href, n, label, done }: { href: string; n: number; label: string; done: string }) {
  if (!n) {
    return (
      <Link href={href} className="press card flex items-center gap-3 p-4">
        <span aria-hidden className="flex size-9 flex-none items-center justify-center rounded-full bg-won-soft text-won">✓</span>
        <span className="text-sm font-semibold text-ink-2">{done}</span>
      </Link>
    );
  }
  return (
    <Link href={href} className="press flex items-center gap-3 rounded-[24px] bg-tag p-4 shadow-[0_14px_34px_-18px_rgba(138,83,0,0.35)]">
      <span className="flex size-9 flex-none items-center justify-center rounded-full bg-accent font-display text-lg text-white tabular-nums">{n > 1 ? n : "!"}</span>
      <span className="flex-1 text-sm font-semibold text-tag-ink">{n > 1 ? label : label.replace(/^malipo yanasubiri/, "Malipo 1 linasubiri").replace(/^mechi zinahitaji/, "Mechi 1 inahitaji")}</span>
      <span aria-hidden className="text-tag-ink">→</span>
    </Link>
  );
}
