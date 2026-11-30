import { getStore } from "@/lib/store";
import { dayLabel, selectionLabel, timeHM } from "@/lib/format";
import { ResolveForm } from "./ResolveForm";
import { AdminTitle, tagCls } from "../ui";
import { getLang } from "@/lib/lang";
import { adminDict } from "@/lib/i18n-admin";

export const dynamic = "force-dynamic";

export default async function Review() {
  const flagged = await getStore().listFlaggedPicks();
  const lang = await getLang();
  const a = adminDict[lang].review;
  return (
    <div className="flex flex-col gap-3">
      <AdminTitle title={a.title}>
        {a.intro}
      </AdminTitle>
      {flagged.length === 0 && <p className="card p-6 text-center text-sm text-muted">{a.none}</p>}
      <ul className="flex flex-col gap-3">
        {flagged.map((p) => (
          <li key={p.id} className="card flex flex-col gap-4 p-5">
            <div>
              <p className="text-xs font-semibold text-muted">{dayLabel(p.slipDate, lang)} · {p.tier === "vip" ? "VIP" : a.free} · {p.league} · {timeHM(p.kickoffAt)}</p>
              <p className="mt-0.5 text-lg font-semibold">{p.home} vs {p.away}</p>
              <p className="text-sm text-ink-2">{selectionLabel(p.selection, p.home, p.away, lang)} @ {p.odds.toFixed(2)}</p>
              <p className={`mt-2 inline-block ${tagCls}`}>{p.reviewReason}</p>
            </div>
            <ResolveForm pickId={p.id} suggested={p.reviewReason ?? ""} />
          </li>
        ))}
      </ul>
    </div>
  );
}
