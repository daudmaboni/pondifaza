import { getStore } from "@/lib/store";
import { dayLabel, selectionLabel, timeHM } from "@/lib/format";
import { ResolveForm } from "./ResolveForm";
import { AdminTitle, tagCls } from "../ui";

export const dynamic = "force-dynamic";

export default async function Review() {
  const flagged = await getStore().listFlaggedPicks();
  return (
    <div className="flex flex-col gap-3">
      <AdminTitle title="Mechi za kuamua">
        Hizi ni mechi ambazo mfumo haukuweza kuamua wenyewe (imeahirishwa, imesitishwa, matokeo hayapo…). Kawaida: imeahirishwa = void.
      </AdminTitle>
      {flagged.length === 0 && <p className="card p-6 text-center text-sm text-muted">Hakuna kitu cha kuamua. Mfumo umetatua kila kitu.</p>}
      <ul className="flex flex-col gap-3">
        {flagged.map((p) => (
          <li key={p.id} className="card flex flex-col gap-4 p-5">
            <div>
              <p className="text-xs font-semibold text-muted">{dayLabel(p.slipDate)} · {p.tier === "vip" ? "VIP" : "Bure"} · {p.league} · {timeHM(p.kickoffAt)}</p>
              <p className="mt-0.5 text-lg font-semibold">{p.home} vs {p.away}</p>
              <p className="text-sm text-ink-2">{selectionLabel(p.selection, p.home, p.away)} @ {p.odds.toFixed(2)}</p>
              <p className={`mt-2 inline-block ${tagCls}`}>{p.reviewReason}</p>
            </div>
            <ResolveForm pickId={p.id} suggested={p.reviewReason ?? ""} />
          </li>
        ))}
      </ul>
    </div>
  );
}
