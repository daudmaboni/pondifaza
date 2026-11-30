"use client";

import { useState, useTransition } from "react";
import { settleNow } from "@/app/actions/admin";

export function SettleButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        disabled={pending}
        onClick={() => start(async () => {
          try {
            const r = await settleNow();
            setMsg(r.checked === 0 ? "Hakuna mechi inayosubiri." : `Mechi ${r.checked} zimeangaliwa · ${r.settled} zimetatuliwa · ${r.flagged} zinahitaji uamuzi`);
          } catch {
            setMsg("Imeshindikana kufikia live scores. Jaribu tena.");
          }
        })}
        className="press h-12 rounded-full bg-accent px-6 font-semibold text-white"
      >
        {pending ? "Inaangalia…" : "Angalia matokeo sasa"}
      </button>
      {msg && <p className="text-sm font-semibold text-ink-2" aria-live="polite">{msg}</p>}
    </div>
  );
}
