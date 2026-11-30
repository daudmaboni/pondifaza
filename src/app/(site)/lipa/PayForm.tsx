"use client";

import { useActionState, useState } from "react";
import { submitPayment, type PayState } from "@/app/actions/pay";
import { SubmitButton } from "@/components/SubmitButton";
import { CopyButton } from "@/components/CopyButton";
import { useT } from "@/components/LangProvider";
import { NETWORK_LABELS } from "@/lib/config";
import type { PayMethod } from "@/lib/types";

const fieldCls =
  "h-[54px] w-full rounded-xl border-[1.5px] border-line-strong bg-card px-4 text-[17px] font-semibold outline-pitch aria-[invalid=true]:border-danger";

/**
 * Step 1: pick a network and see the number to pay to.
 * Step 2: the number you paid from + the transaction ID from the SMS.
 */
export function PayForm({ plan, amount, methods, defaultPayer }: {
  plan: string; amount: string; methods: PayMethod[]; defaultPayer: string;
}) {
  const t = useT();
  const [state, action] = useActionState<PayState, FormData>(submitPayment, {});
  const [methodId, setMethodId] = useState(methods.length === 1 ? methods[0].id : "");
  const [payer, setPayer] = useState(defaultPayer);
  const [ref, setRef] = useState("");
  const e = state.errors ?? {};
  const method = methods.find((m) => m.id === methodId);
  const clean = ref.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const payerOk = /^(?:\+?255|0)?[67]\d{8}$/.test(payer.replace(/[\s-]/g, ""));
  const isLipa = method?.network === "lipa";
  const steps = method ? (isLipa ? t.pay.stepsLipa(amount) : t.pay.stepsPhone(NETWORK_LABELS[method.network], amount)) : [];

  return (
    <form action={action} className="flex flex-col gap-3.5">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="method" value={methodId} />

      <section className="flex flex-col gap-3 card p-5">
        <h2 className="text-[13px] font-semibold text-ink-2">{t.pay.step1}</h2>
        <div role="radiogroup" aria-label={t.pay.step1} className="grid grid-cols-2 gap-2">
          {methods.map((m) => {
            const on = m.id === methodId;
            return (
              <button
                key={m.id} type="button" role="radio" aria-checked={on} onClick={() => setMethodId(m.id)}
                className={`press flex h-12 items-center justify-center rounded-full border-[1.5px] px-3 text-sm font-semibold transition-colors ${
                  on ? "border-ink bg-ink text-card" : "border-line-strong bg-card text-ink"
                }`}
              >
                {NETWORK_LABELS[m.network]}
              </button>
            );
          })}
        </div>
        {e.method && <p className="text-xs font-semibold text-danger">{e.method}</p>}

        {method && (
          <div className="reveal flex flex-col gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border-[1.5px] border-dashed border-pitch bg-chalk p-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-muted">{isLipa ? t.pay.lipaNamba : t.pay.sendTo} · {NETWORK_LABELS[method.network]}</p>
                <p className="font-display text-3xl font-medium tabular-nums">{method.number}</p>
              </div>
              <CopyButton text={method.number.replace(/\D/g, "") || method.number} label={t.slip.copyShort} />
            </div>
            <div className="flex justify-between text-sm"><span className="text-muted">{t.pay.name}</span><strong>{method.accountName}</strong></div>
            <div className="flex justify-between text-sm"><span className="text-muted">{t.pay.amount}</span><strong>{amount}</strong></div>
            <ol className="list-decimal space-y-1 pl-5 text-[13px] text-ink-2">
              {steps.map((s) => <li key={s}>{s}</li>)}
              <li>{t.pay.stepCheck(method.accountName)}</li>
            </ol>
          </div>
        )}
      </section>

      {method && (
        <section className="reveal flex flex-col gap-3 card p-5">
          <h2 className="text-[13px] font-semibold text-ink-2">{t.pay.step2}</h2>

          <label htmlFor="payer" className="-mb-1.5 text-xs font-semibold text-muted">{t.pay.payerLabel}</label>
          <input
            id="payer" name="payer" value={payer} onChange={(ev) => setPayer(ev.target.value)} inputMode="tel" autoComplete="tel"
            aria-invalid={Boolean(e.payer)} className={fieldCls} placeholder={t.pay.payerPlaceholder}
          />
          {e.payer && <p className="text-xs font-semibold text-danger">{e.payer}</p>}

          <label htmlFor="reference" className="-mb-1.5 mt-1 text-xs font-semibold text-muted">{t.pay.refLabel}</label>
          <input
            id="reference" name="reference" value={ref} onChange={(ev) => setRef(ev.target.value)} autoCapitalize="characters"
            aria-invalid={Boolean(e.reference)} aria-describedby="ref-help" className={`${fieldCls} uppercase`}
            placeholder={t.pay.refPlaceholder}
          />
          <p id="ref-help" className={`text-xs ${e.reference ? "font-semibold text-danger" : "text-muted"}`}>
            {e.reference ?? t.pay.refHelp}
          </p>
        </section>
      )}

      {e.form && <p className="rounded-xl bg-lost-soft px-3 py-2 text-sm font-semibold text-lost">{e.form}</p>}
      {method && <SubmitButton disabled={clean.length < 6 || !payerOk}>{t.pay.submit}</SubmitButton>}
    </form>
  );
}
