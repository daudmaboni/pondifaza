"use client";

import { useState, useTransition } from "react";
import { deletePayMethod, savePayMethod } from "@/app/actions/admin";
import { useLang } from "@/components/LangProvider";
import { adminDict } from "@/lib/i18n-admin";
import { NETWORK_LABELS } from "@/lib/config";
import { PAY_NETWORKS, type PayMethod, type PayNetwork } from "@/lib/types";
import { inputCls } from "../ui";

type Draft = { id?: string; network: PayNetwork; number: string; accountName: string; enabled: boolean };
const blank: Draft = { network: "mpesa", number: "", accountName: "PONDI TECHNOLOGIES", enabled: true };

/** The numbers customers see on the payment page: add, edit, hide, delete. */
export function PayMethods({ methods }: { methods: PayMethod[] }) {
  const a = adminDict[useLang()].payments;
  const [draft, setDraft] = useState<Draft | null>(methods.length ? null : blank);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [arming, setArming] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError("");
    start(async () => {
      const r = await fn();
      if (r.ok) after?.();
      else setError(r.error ?? "");
    });
  }

  const valid = draft && draft.number.replace(/\s/g, "").length >= 3 && draft.accountName.trim().length >= 2;

  return (
    <section className="flex flex-col gap-3 card p-5">
      <div>
        <h2 className="font-display text-xl">{a.methodsTitle}</h2>
        <p className="mt-1 text-sm text-ink-2">{a.methodsIntro}</p>
      </div>

      {methods.length === 0 && !draft && <p className="text-sm text-muted">{a.methodsNone}</p>}

      <ul className="flex flex-col gap-2">
        {methods.map((m) => (
          <li key={m.id} className={`flex flex-col gap-3 rounded-2xl border border-line p-3 ${m.enabled ? "" : "opacity-60"}`}>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">{NETWORK_LABELS[m.network]} · {m.enabled ? a.on : a.off}</p>
              <p className="font-mono text-lg font-semibold">{m.number}</p>
              <p className="text-sm text-ink-2">{m.accountName}</p>
            </div>
            <div className="flex gap-1.5 [&>button]:flex-1">
              <button type="button" disabled={pending} onClick={() => setDraft({ ...m })} className="press h-10 rounded-full bg-ground px-4 text-sm font-semibold">{a.edit}</button>
              <button type="button" disabled={pending} onClick={() => run(() => savePayMethod({ ...m, enabled: !m.enabled }))} className="press h-10 rounded-full bg-ground px-4 text-sm font-semibold">
                {m.enabled ? a.hide : a.show}
              </button>
              <button
                type="button" disabled={pending}
                onClick={() => (arming === m.id ? run(() => deletePayMethod(m.id), () => setArming(null)) : setArming(m.id))}
                onBlur={() => setArming(null)}
                className={`press h-10 rounded-full border-[1.5px] border-danger px-4 text-sm font-semibold ${arming === m.id ? "bg-danger text-white" : "text-danger"}`}
              >
                {arming === m.id ? a.removeSure : a.remove}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {draft ? (
        <div className="reveal flex flex-col gap-2.5 rounded-2xl bg-ground p-3">
          <label className="text-xs font-semibold text-muted" htmlFor="pm-network">{a.network}</label>
          <select id="pm-network" value={draft.network} onChange={(e) => setDraft({ ...draft, network: e.target.value as PayNetwork })} className={inputCls}>
            {PAY_NETWORKS.map((n) => <option key={n} value={n}>{NETWORK_LABELS[n]}</option>)}
          </select>
          <label className="text-xs font-semibold text-muted" htmlFor="pm-number">{a.number}</label>
          <input id="pm-number" inputMode="tel" value={draft.number} onChange={(e) => setDraft({ ...draft, number: e.target.value })} placeholder="0754 123 456" className={inputCls} />
          <label className="text-xs font-semibold text-muted" htmlFor="pm-name">{a.accountName}</label>
          <input id="pm-name" value={draft.accountName} onChange={(e) => setDraft({ ...draft, accountName: e.target.value })} className={`${inputCls} uppercase`} />
          <div className="mt-1 flex gap-2">
            <button
              type="button" disabled={pending || !valid}
              onClick={() => run(() => savePayMethod(draft), () => setDraft(null))}
              className="press h-12 flex-1 rounded-full bg-accent font-semibold text-on-accent disabled:opacity-50"
            >
              {pending ? a.saving : a.save}
            </button>
            {methods.length > 0 && (
              <button type="button" onClick={() => { setDraft(null); setError(""); }} className="press h-12 rounded-full px-5 font-semibold text-ink-2">{a.cancel}</button>
            )}
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setDraft(blank)} className="press h-12 rounded-full border-[1.5px] border-line-strong font-semibold">+ {a.add}</button>
      )}
      {error && <p className="text-sm font-semibold text-lost">{error}</p>}
    </section>
  );
}
