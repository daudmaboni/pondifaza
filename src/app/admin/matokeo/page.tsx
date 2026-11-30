import { getStore } from "@/lib/store";
import { dayLabel, selectionLabel, timeHM } from "@/lib/format";
import { ResolveForm } from "./ResolveForm";

export const dynamic = "force-dynamic";

export default async function Review() {
  const flagged = await getStore().listFlaggedPicks();
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl font-medium">MECHI ZA KUAMUA</h1>
      <p className="text-sm text-ink-2">
        Hizi ni mechi ambazo mfumo haukuweza kuamua wenyewe (imeahirishwa, imesitishwa, matokeo hayapo…). Kawaida: imeahirishwa = void.
      </p>
      {flagged.length === 0 && <p className="rounded-2xl bg-card p-5 text-center text-sm text-muted">Hakuna kitu cha kuamua. Mfumo umetatua kila kitu.</p>}
      <ul className="flex flex-col gap-2">
        {flagged.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
            <div>
              <p className="text-xs font-semibold text-muted">{dayLabel(p.slipDate)} · {p.tier === "vip" ? "VIP" : "Bure"} · {p.league} · {timeHM(p.kickoffAt)}</p>
              <p className="font-semibold">{p.home} vs {p.away}</p>
              <p className="text-sm text-ink-2">{selectionLabel(p.selection, p.home, p.away)} @ {p.odds.toFixed(2)}</p>
              <p className="mt-1 inline-block rounded-md bg-[#FFF4C2] px-2 py-0.5 text-xs font-semibold text-[#8a6700]">{p.reviewReason}</p>
            </div>
            <ResolveForm pickId={p.id} suggested={p.reviewReason ?? ""} />
          </li>
        ))}
      </ul>
    </div>
  );
}
