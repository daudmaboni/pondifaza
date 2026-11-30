import { getStore } from "@/lib/store";
import { longDate } from "@/lib/format";
import { GrantButtons } from "./GrantButtons";

export const dynamic = "force-dynamic";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const users = await getStore().searchUsers(q);
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl font-medium">WATEJA</h1>
      <form className="flex gap-2">
        <label htmlFor="q" className="sr-only">Tafuta</label>
        <input id="q" name="q" defaultValue={q} placeholder="Jina au namba ya simu" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-card px-3" />
        <button className="press h-12 flex-none rounded-xl bg-pitch px-4 font-semibold text-white">Tafuta</button>
      </form>
      {users.length === 0 && (
        <p className="rounded-2xl bg-card p-5 text-center text-sm text-ink-2">
          Hakuna mteja{q ? <> anayelingana na &ldquo;<strong>{q}</strong>&rdquo;. <a href="/admin/wateja" className="font-semibold text-pitch underline">Ona wote</a></> : " bado."}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-4">
            <div>
              <p className="font-semibold">{u.name} {u.isAdmin && <span className="rounded bg-pitch px-1.5 text-[10px] text-white">ADMIN</span>}</p>
              <p className="text-sm text-muted">{u.phone}</p>
              <p className={`text-xs font-semibold ${u.vipEndsAt ? "text-won" : "text-muted"}`}>{u.vipEndsAt ? `VIP mpaka ${longDate(u.vipEndsAt)}` : "Hana VIP"}</p>
            </div>
            <GrantButtons userId={u.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
