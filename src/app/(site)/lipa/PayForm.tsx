"use client";

import { useActionState, useState } from "react";
import { submitPayment, type PayState } from "@/app/actions/pay";
import { SubmitButton } from "@/components/SubmitButton";
import { CopyButton } from "@/components/CopyButton";
import { Sheet } from "@/components/Sheet";
import { useT } from "@/components/LangProvider";
import { NETWORK_LABELS, SUPPORT_WHATSAPP } from "@/lib/config";
import { CUSTOMER_NETWORKS, NETWORK_COLORS, USSD, targetFor, type CustomerNetwork } from "@/lib/payGuide";
import type { PayMethod } from "@/lib/types";

const fieldCls =
  "h-[54px] w-full rounded-xl border-[1.5px] border-line-strong bg-card px-4 text-[17px] font-semibold outline-pitch aria-[invalid=true]:border-danger";

/**
 * 1. Customer taps the network they pay with → a sheet shows the dial code
 *    and exact steps to pay our number.
 * 2. After paying: the number they paid from + the transaction ID.
 */
export function PayForm({ plan, amount, methods, defaultPayer }: {
  plan: string; amount: string; methods: PayMethod[]; defaultPayer: string;
}) {
  const t = useT();
  const [state, action] = useActionState<PayState, FormData>(submitPayment, {});
  const [open, setOpen] = useState<CustomerNetwork | null>(null);
  const [net, setNet] = useState<CustomerNetwork | null>(null);
  const [payer, setPayer] = useState(defaultPayer);
  const [ref, setRef] = useState("");
  const e = state.errors ?? {};
  const clean = ref.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const payerOk = /^(?:\+?255|0)?[67]\d{8}$/.test(payer.replace(/[\s-]/g, ""));

  const sheetTarget = open ? targetFor(open, methods) : null;
  const chosen = net ? targetFor(net, methods) : null;

  function stepsFor(n: CustomerNetwork) {
    const target = targetFor(n, methods);
    const code = USSD[n];
    if (!target) return t.pay.guide.stepsPhone(code, amount);
    if (target.kind === "lipa") return t.pay.guide.stepsLipa(code, amount);
    if (target.kind === "other") return t.pay.guide.stepsOther(code, NETWORK_LABELS[target.method.network], amount);
    return t.pay.guide.stepsPhone(code, amount);
  }

  return (
    <form action={action} className="flex flex-col gap-3.5">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="network" value={net ?? ""} />
      <input type="hidden" name="method" value={chosen?.method.id ?? ""} />

      <section className="flex flex-col gap-3 card p-5">
        <div>
          <h2 className="font-display text-xl font-medium">{t.pay.guide.title}</h2>
          <p className="text-sm text-ink-2">{t.pay.guide.subtitle}</p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {CUSTOMER_NETWORKS.map((n) => {
            const c = NETWORK_COLORS[n];
            const on = n === net;
            return (
              <button
                key={n} type="button" onClick={() => setOpen(n)}
                className={`press flex flex-col items-start gap-2 rounded-2xl border-[1.5px] p-3.5 text-left transition-colors ${on ? "border-ink" : "border-line-strong"} bg-card`}
              >
                <span className="flex size-10 items-center justify-center rounded-xl text-sm font-black" style={{ background: c.bg, color: c.fg }}>
                  {NETWORK_LABELS[n].slice(0, 1)}
                </span>
                <span className="text-[15px] font-semibold leading-tight">{NETWORK_LABELS[n]}</span>
                <span className="font-mono text-xs text-muted">{USSD[n]}</span>
              </button>
            );
          })}
        </div>
        {e.method && <p className="text-xs font-semibold text-danger">{e.method}</p>}
      </section>

      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open ? t.pay.guide.sheetTitle(NETWORK_LABELS[open]) : ""}>
        {open && (
          <div className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto">
            {sheetTarget ? (
              <>
                <div className="flex items-center gap-2.5 rounded-xl border-[1.5px] border-dashed border-pitch bg-chalk p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-muted">
                      {sheetTarget.method.network === "lipa" ? t.pay.lipaNamba : t.pay.sendTo} · {NETWORK_LABELS[sheetTarget.method.network]}
                    </p>
                    <p className="font-display text-3xl font-medium tabular-nums">{sheetTarget.method.number}</p>
                  </div>
                  <CopyButton text={sheetTarget.method.number.replace(/\D/g, "") || sheetTarget.method.number} label={t.slip.copyShort} />
                </div>
                <div className="flex justify-between text-sm"><span className="text-muted">{t.pay.name}</span><strong>{sheetTarget.method.accountName}</strong></div>
              </>
            ) : (
              <p className="rounded-xl bg-tag px-3 py-2 text-sm text-tag-ink">{t.pay.guide.noNumber}</p>
            )}
            <div className="flex justify-between text-sm"><span className="text-muted">{t.pay.amount}</span><strong>{amount}</strong></div>

            <ol className="flex flex-col gap-2">
              {stepsFor(open).map((s, i) => (
                <li key={s} className="flex gap-3 text-sm">
                  <span className="flex size-6 flex-none items-center justify-center rounded-full bg-ink text-xs font-semibold text-card">{i + 1}</span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
              {sheetTarget && (
                <li className="flex gap-3 text-sm">
                  <span className="flex size-6 flex-none items-center justify-center rounded-full bg-ink text-xs font-semibold text-card">✓</span>
                  <span className="pt-0.5">{t.pay.stepCheck(sheetTarget.method.accountName)}</span>
                </li>
              )}
            </ol>

            <a href={`tel:${USSD[open].replace(/#/g, "%23")}`}
              className="press flex h-12 items-center justify-center rounded-full border-[1.5px] border-ink font-semibold">
              {t.pay.guide.dial(USSD[open])}
            </a>
            {sheetTarget ? (
              <button type="button" onClick={() => { setNet(open); setOpen(null); }}
                className="press flex h-[54px] items-center justify-center rounded-full bg-accent font-semibold text-on-accent">
                {t.pay.guide.paid}
              </button>
            ) : SUPPORT_WHATSAPP ? (
              <a href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}`}
                className="press flex h-[54px] items-center justify-center rounded-full bg-accent font-semibold text-on-accent">
                {t.payStatus.help}
              </a>
            ) : null}
          </div>
        )}
      </Sheet>

      {net && chosen && (
        <section className="reveal flex flex-col gap-3 card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-ink-2">{t.pay.step2}</h2>
            <button type="button" onClick={() => setOpen(net)} className="tap text-xs font-semibold text-pitch">
              {t.pay.guide.seeSteps(NETWORK_LABELS[net])}
            </button>
          </div>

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
      {net && chosen && <SubmitButton disabled={clean.length < 6 || !payerOk}>{t.pay.submit}</SubmitButton>}
    </form>
  );
}
