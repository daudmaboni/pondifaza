import { getStore } from "@/lib/store";
import { PLANS } from "@/lib/config";
import { timeHM, tzDate, tzs, dayLabel } from "@/lib/format";
import { PaymentRow } from "./PaymentRow";

export const dynamic = "force-dynamic";

export default async function Payments() {
  const store = getStore();
  const [pending, recent] = await Promise.all([store.listPayments("pending"), store.listPayments()]);
  const done = recent.filter((p) => p.status !== "pending").slice(0, 20);

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl font-medium">MALIPO</h1>
      <p className="text-sm text-ink-2">
        Linganisha kila namba ya muamala na SMS/statement ya Lipa Namba kabla ya kuthibitisha. Hakikisha kiasi kinalingana na pasi.
      </p>
      {pending.length === 0 && <p className="rounded-2xl bg-card p-5 text-center text-sm text-muted">Hakuna malipo yanayosubiri. 👍</p>}
      <ul className="flex flex-col gap-2">
        {pending.map((p) => (
          <PaymentRow key={p.id} row={{
            id: p.id, userName: p.userName, userPhone: p.userPhone, plan: p.plan, planName: PLANS[p.plan].name,
            amount: tzs(p.amountTzs), reference: p.reference, created: `${dayLabel(tzDate(0, new Date(p.createdAt)))} ${timeHM(p.createdAt)}`,
          }} />
        ))}
      </ul>

      {done.length > 0 && (
        <>
          <h2 className="mt-3 font-semibold">Yaliyoshughulikiwa karibuni</h2>
          <div className="overflow-x-auto rounded-2xl bg-card">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted"><tr><th className="p-3">Mteja</th><th className="p-3">Muamala</th><th className="p-3">Kiasi</th><th className="p-3">Hali</th></tr></thead>
              <tbody>
                {done.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="p-3">{p.userName}</td>
                    <td className="p-3 font-mono">{p.reference}</td>
                    <td className="p-3">{tzs(p.amountTzs)}</td>
                    <td className={`p-3 font-semibold ${p.status === "paid" ? "text-won" : "text-lost"}`}>{p.status === "paid" ? "Imelipwa" : "Imekataliwa"}</td>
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
