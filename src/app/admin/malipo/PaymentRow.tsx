"use client";

import { useRef, useState, useTransition } from "react";
import { confirmPayment, rejectPayment } from "@/app/actions/admin";

type Row = { id: string; userName: string; userPhone: string; plan: string; planName: string; amount: string; reference: string; created: string };

/**
 * Confirm is the one main action. Reject is styled as danger and waits 6 s
 * with an Undo before it is sent (Glide rule 3: people slip).
 */
export function PaymentRow({ row }: { row: Row }) {
  const [state, setState] = useState<"idle" | "confirmed" | "rejecting" | "rejected" | "error">("idle");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
        await rejectPayment(row.id, "Hatukuona muamala huu kwenye malipo ya Lipa Namba.");
        setState("rejected");
      });
    }, 6000);
  }
  function undo() {
    if (timer.current) clearTimeout(timer.current);
    setState("idle");
  }

  if (state === "confirmed") return <li className="rounded-2xl bg-won-soft p-4 text-sm font-semibold text-won">✓ {row.userName}: VIP imefunguliwa ({row.planName})</li>;
  if (state === "rejected") return <li className="rounded-2xl bg-lost-soft p-4 text-sm font-semibold text-lost">{row.reference} imekataliwa</li>;

  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{row.userName} <span className="font-normal text-muted">{row.userPhone}</span></p>
          <p className="text-sm text-ink-2">{row.planName} · <strong>{row.amount}</strong> · {row.created}</p>
        </div>
        <p className="rounded-lg bg-ground px-2.5 py-1.5 font-mono text-base font-semibold ">{row.reference}</p>
      </div>
      {state === "rejecting" ? (
        <div className="flex items-center justify-between rounded-xl bg-ink px-4 py-3 text-sm text-white">
          <span>Inakataliwa…</span>
          <button onClick={undo} className="press font-semibold text-accent">Rudisha</button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button disabled={pending} onClick={confirm} className="press h-12 flex-1 rounded-xl bg-accent font-semibold text-white">
            {pending ? "Inathibitisha…" : "Thibitisha · fungua VIP"}
          </button>
          <button disabled={pending} onClick={reject} className="press h-12 rounded-xl border-2 border-danger px-4 font-semibold text-danger">
            Kataa malipo
          </button>
        </div>
      )}
      {state === "error" && <p className="text-sm font-semibold text-lost">{error}</p>}
    </li>
  );
}
