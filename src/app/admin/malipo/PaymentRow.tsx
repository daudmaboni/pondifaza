"use client";

import { useRef, useState, useTransition } from "react";
import { confirmPayment, rejectPayment } from "@/app/actions/admin";
import { useLang } from "@/components/LangProvider";
import { adminDict } from "@/lib/i18n-admin";

type Row = { id: string; userName: string; userPhone: string; plan: string; planName: string; amount: string; reference: string; created: string; network: string | null; payerPhone: string | null };

/**
 * Confirm is the one main action. Reject is styled as danger and waits 6 s
 * with an Undo before it is sent (Glide rule 3: people slip).
 */
export function PaymentRow({ row }: { row: Row }) {
  const [state, setState] = useState<"idle" | "confirmed" | "rejecting" | "rejected" | "error">("idle");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const a = adminDict[useLang()].payments;

  function confirm() {
    start(async () => {
      const r = await confirmPayment(row.id);
      if (r.ok) setState("confirmed");
      else { setState("error"); setError(r.error); }
    });
  }
  function reject() {
    setState("rejecting");
    timer.current = setTimeout(() => {
      start(async () => {
        await rejectPayment(row.id, "Hatukuona muamala huu kwenye malipo yetu.");
        setState("rejected");
      });
    }, 6000);
  }
  function undo() {
    if (timer.current) clearTimeout(timer.current);
    setState("idle");
  }

  if (state === "confirmed") return <li className="reveal rounded-[24px] bg-won-soft p-5 text-sm font-semibold text-won">✓ {a.confirmed(row.userName, row.planName)}</li>;
  if (state === "rejected") return <li className="reveal rounded-[24px] bg-lost-soft p-5 text-sm font-semibold text-lost">{a.rejectedRow(row.reference)}</li>;

  return (
    <li className="card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-lg font-semibold">{row.userName} <span className="text-sm font-normal text-muted">{row.userPhone}</span></p>
          <p className="text-sm text-ink-2">{row.planName} · <strong className="text-won">{row.amount}</strong> · {row.created}</p>
          {(row.network || row.payerPhone) && (
            <p className="text-sm text-ink-2">{a.paidFrom}: <strong>{[row.network, row.payerPhone].filter(Boolean).join(" · ")}</strong></p>
          )}
        </div>
        <p className="rounded-xl bg-ground px-3 py-1.5 font-mono text-base font-semibold tracking-wide">{row.reference}</p>
      </div>
      {state === "rejecting" ? (
        <div className="flex h-12 items-center justify-between rounded-full bg-field-deep px-5 text-sm text-white">
          <span>{a.rejecting}</span>
          <button onClick={undo} className="press tap font-semibold text-gem">{a.undo}</button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button disabled={pending} onClick={confirm} className="press h-12 flex-1 rounded-full bg-accent font-semibold text-on-accent">
            {pending ? a.confirming : a.confirm}
          </button>
          <button disabled={pending} onClick={reject} className="press h-12 rounded-full border-[1.5px] border-danger px-5 font-semibold text-danger">
            {a.reject}
          </button>
        </div>
      )}
      {state === "error" && <p className="text-sm font-semibold text-lost">{error}</p>}
    </li>
  );
}
