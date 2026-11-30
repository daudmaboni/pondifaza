import { getStore } from "@/lib/store";
import { longDate } from "@/lib/format";
import { GrantButtons } from "./GrantButtons";
import { AdminTitle, inputCls } from "../ui";

export const dynamic = "force-dynamic";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const users = await getStore().searchUsers(q);
  return (
    <div className="flex flex-col gap-3">
      <AdminTitle title="Wateja" />
      <form className="flex gap-2">
        <label htmlFor="q" className="sr-only">Tafuta</label>
        <input id="q" name="q" defaultValue={q} placeholder="Jina au namba ya simu" className={`${inputCls} min-w-0 flex-1`} />
        <button className="press h-12 flex-none rounded-full bg-accent px-5 font-semibold text-white">Tafuta</button>
      </form>
      {users.length === 0 && (
        <p className="card p-6 text-center text-sm text-ink-2">
          Hakuna mteja{q ? <> anayelingana na &ldquo;<strong>{q}</strong>&rdquo;. <a href="/admin/wateja" className="font-semibold text-pitch underline">Ona wote</a></> : " bado."}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {users.map((u) => (
          <li key={u.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-semibold">{u.name} {u.isAdmin && <span className="ml-1 rounded-full bg-accent px-2 py-0.5 align-middle text-[10px] font-semibold text-white">ADMIN</span>}</p>
              <p className="text-sm text-muted">{u.phone}</p>
              <p className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.vipEndsAt ? "forest" : "bg-ground text-muted"}`}>{u.vipEndsAt && <span className="size-1.5 rounded-full bg-gem" aria-hidden />}{u.vipEndsAt ? `VIP mpaka ${longDate(u.vipEndsAt)}` : "Hana VIP"}</p>
            </div>
            <GrantButtons userId={u.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
