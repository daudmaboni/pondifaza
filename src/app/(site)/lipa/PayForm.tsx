"use client";

import { useActionState, useState } from "react";
import { submitPayment, type PayState } from "@/app/actions/pay";
import { SubmitButton } from "@/components/SubmitButton";

export function PayForm({ plan }: { plan: string }) {
  const [state, action] = useActionState<PayState, FormData>(submitPayment, {});
  const [ref, setRef] = useState("");
  const clean = ref.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-3.5">
      <input type="hidden" name="plan" value={plan} />
      <section className="flex flex-col gap-2.5 rounded-2xl bg-card p-4">
        <label htmlFor="reference" className="text-[13px] font-bold text-ink-2">2. Weka namba ya muamala (Transaction ID)</label>
        <input
          id="reference" name="reference" value={ref} onChange={(ev) => setRef(ev.target.value)} autoCapitalize="characters"
          aria-invalid={Boolean(e.reference)} aria-describedby="ref-help"
          className="h-[54px] w-full rounded-xl border-[1.5px] border-[#C9D2CC] bg-card px-4 text-[17px] font-semibold uppercase outline-pitch aria-[invalid=true]:border-danger"
          placeholder="Mf. QK72HD91LP"
        />
        <p id="ref-help" className={`text-xs ${e.reference ? "font-semibold text-danger" : "text-muted"}`}>
          {e.reference ?? "Ipo kwenye SMS ya uthibitisho uliyopokea baada ya kulipa."}
        </p>
      </section>
      {e.form && <p className="rounded-xl bg-lost-soft px-3 py-2 text-sm font-semibold text-lost">{e.form}</p>}
      <SubmitButton disabled={clean.length < 6} pendingLabel="Inatuma…">Nimeshalipa</SubmitButton>
    </form>
  );
}
