import Link from "next/link";
import { getStore } from "@/lib/store";
import { addDays, tzDate, tzs } from "@/lib/format";
import { record, winRate } from "@/lib/views";
import { usingSampleFootballData } from "@/lib/football";
import { smsConfigured } from "@/lib/sms";
import { DEMO_MODE, LIPA_NAMBA } from "@/lib/config";
import { SettleButton } from "./SettleButton";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const store = getStore();
  const today = tzDate();
  const [s, free, vip, todayFree, todayVip] = await Promise.all([
    store.stats(today),
    store.listSlips({ tier: "free", from: addDays(today, -30), to: addDays(today, -1) }),
    store.listSlips({ tier: "vip", from: addDays(today, -30), to: addDays(today, -1) }),
    store.getSlip(today, "free"),
    store.getSlip(today, "vip"),
  ]);

  const cards = [
    { label: "Mapato leo", value: tzs(s.revenueToday) },
    { label: "Mapato mwezi huu", value: tzs(s.revenueMonth) },
    { label: "VIP hai", value: String(s.activeVip) },
    { label: "Wapya siku 7", value: String(s.newUsers7d) },
    { label: "Ushindi Bure (siku 30)", value: `${winRate(record(free))}%` },
    { label: "Ushindi VIP (siku 30)", value: `${winRate(record(vip))}%` },
  ];

  const setup = [
    { ok: !DEMO_MODE, text: "Supabase (database)" },
    { ok: !usingSampleFootballData, text: "API-Football key (live scores)" },
    { ok: smsConfigured, text: "Beem SMS (code za kuingia)" },
    { ok: !LIPA_NAMBA.startsWith("["), text: "Lipa Namba" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl bg-card p-4">
            <p className="text-xs font-semibold text-muted">{c.label}</p>
            <p className="font-display text-3xl font-medium">{c.value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-2 sm:grid-cols-2">
        <Todo href="/admin/malipo" n={s.pendingPayments} label="malipo yanasubiri kuthibitishwa" />
        <Todo href="/admin/matokeo" n={s.flaggedPicks} label="mechi zinahitaji uamuzi" />
        <Todo href="/admin/mkeka" n={todayFree ? 0 : 1} label={todayFree ? "Mkeka wa bure wa leo upo" : "Mkeka wa bure wa leo haujawekwa"} />
        <Todo href="/admin/mkeka" n={todayVip ? 0 : 1} label={todayVip ? "Mkeka wa VIP wa leo upo" : "Mkeka wa VIP wa leo haujawekwa"} />
      </section>

      <section className="rounded-2xl bg-card p-4">
        <h2 className="font-semibold">Matokeo ya mechi</h2>
        <p className="mb-3 text-sm text-muted">Yanajiendesha kila dakika 15 kupitia cron. Bonyeza kama unataka kuangalia sasa hivi.</p>
        <SettleButton />
      </section>

      <section className="rounded-2xl bg-card p-4">
        <h2 className="mb-2 font-semibold">Mipangilio</h2>
        <ul className="space-y-1.5 text-sm">
          {setup.map((x) => (
            <li key={x.text} className="flex items-center gap-2">
              <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${x.ok ? "bg-won-soft text-won" : "bg-[#FFF4C2] text-[#8a6700]"}`}>
                {x.ok ? "Tayari" : "Bado"}
              </span>
              {x.text}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">Weka keys kwenye .env (angalia README).</p>
      </section>
    </div>
  );
}

function Todo({ href, n, label }: { href: string; n: number; label: string }) {
  return (
    <Link href={href} className={`press flex items-center gap-3 rounded-2xl p-4 ${n ? "bg-[#FFF4C2]" : "bg-card"}`}>
      {n > 0 && <span className="font-display text-3xl font-medium">{n > 1 ? n : "!"}</span>}
      <span className="text-sm font-semibold">{n > 1 ? label : label}</span>
    </Link>
  );
}
