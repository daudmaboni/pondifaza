import { getStore } from "@/lib/store";
import { PLANS } from "@/lib/config";
import { timeHM, tzDate, tzs, dayLabel } from "@/lib/format";
import { PaymentRow } from "./PaymentRow";
import { AdminTitle } from "../ui";

export const dynamic = "force-dynamic";

export default async function Payments() {
  const store = getStore();
  const [pending, recent] = await Promise.all([store.listPayments("pending"), store.listPayments()]);
  const done = recent.filter((p) => p.status !== "pending").slice(0, 20);

  return (
    <div className="flex flex-col gap-3">
      <AdminTitle title="Malipo" eyebrow={pending.length ? `${pending.length} yanasubiri` : undefined}>
        Linganisha kila namba ya muamala na SMS/statement ya Lipa Namba kabla ya kuthibitisha. Hakikisha kiasi kinalingana na pasi.
      </AdminTitle>
      {pending.length === 0 && <p className="card p-6 text-center text-sm text-muted">Hakuna malipo yanayosubiri. 👍</p>}
      <ul className="flex flex-col gap-3">
        {pending.map((p) => (
          <PaymentRow key={p.id} row={{
            id: p.id, userName: p.userName, userPhone: p.userPhone, plan: p.plan, planName: PLANS[p.plan].name,
            amount: tzs(p.amountTzs), reference: p.reference, created: `${dayLabel(tzDate(0, new Date(p.createdAt)))} ${timeHM(p.createdAt)}`,
          }} />
        ))}
      </ul>

      {done.length > 0 && (
        <>
          <h2 className="mt-4 px-0.5 font-display text-xl">Yaliyoshughulikiwa karibuni</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted"><tr><th className="px-4 pt-4 pb-2 font-semibold">Mteja</th><th className="px-4 pt-4 pb-2 font-semibold">Muamala</th><th className="px-4 pt-4 pb-2 font-semibold">Kiasi</th><th className="px-4 pt-4 pb-2 font-semibold">Hali</th></tr></thead>
              <tbody>
                {done.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-4 py-3 font-semibold">{p.userName}</td>
                    <td className="px-4 py-3 font-mono">{p.reference}</td>
                    <td className="px-4 py-3 tabular-nums">{tzs(p.amountTzs)}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === "paid" ? "bg-won-soft text-won" : "bg-lost-soft text-lost"}`}>{p.status === "paid" ? "Imelipwa" : "Imekataliwa"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
