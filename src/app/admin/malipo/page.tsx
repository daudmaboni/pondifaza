import { getStore } from "@/lib/store";
import { PLANS } from "@/lib/config";
import { timeHM, tzDate, tzs, dayLabel } from "@/lib/format";
import { PaymentRow } from "./PaymentRow";
import { AdminTitle } from "../ui";
import { getLang } from "@/lib/lang";
import { adminDict } from "@/lib/i18n-admin";

export const dynamic = "force-dynamic";

export default async function Payments() {
  const store = getStore();
  const lang = await getLang();
  const a = adminDict[lang].payments;
  const [pending, recent] = await Promise.all([store.listPayments("pending"), store.listPayments()]);
  const done = recent.filter((p) => p.status !== "pending").slice(0, 20);

  return (
    <div className="flex flex-col gap-3">
      <AdminTitle title={a.title} eyebrow={pending.length ? a.waiting(pending.length) : undefined}>
        {a.intro}
      </AdminTitle>
      {pending.length === 0 && <p className="card p-6 text-center text-sm text-muted">{a.none}</p>}
      <ul className="flex flex-col gap-3">
        {pending.map((p) => (
          <PaymentRow key={p.id} row={{
            id: p.id, userName: p.userName, userPhone: p.userPhone, plan: p.plan, planName: PLANS[p.plan].name,
            amount: tzs(p.amountTzs), reference: p.reference, created: `${dayLabel(tzDate(0, new Date(p.createdAt)), lang)} ${timeHM(p.createdAt)}`,
          }} />
        ))}
      </ul>

      {done.length > 0 && (
        <>
          <h2 className="mt-4 px-0.5 font-display text-xl">{a.recent}</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted"><tr><th className="px-4 pt-4 pb-2 font-semibold">{a.colCustomer}</th><th className="px-4 pt-4 pb-2 font-semibold">{a.colRef}</th><th className="px-4 pt-4 pb-2 font-semibold">{a.colAmount}</th><th className="px-4 pt-4 pb-2 font-semibold">{a.colStatus}</th></tr></thead>
              <tbody>
                {done.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-4 py-3 font-semibold">{p.userName}</td>
                    <td className="px-4 py-3 font-mono">{p.reference}</td>
                    <td className="px-4 py-3 tabular-nums">{tzs(p.amountTzs)}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === "paid" ? "bg-won-soft text-won" : "bg-lost-soft text-lost"}`}>{p.status === "paid" ? a.paid : a.rejected}</span></td>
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
