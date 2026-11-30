"use client";

import { useState, useTransition } from "react";
import { settleNow } from "@/app/actions/admin";
import { useLang } from "@/components/LangProvider";
import { adminDict } from "@/lib/i18n-admin";

export function SettleButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const a = adminDict[useLang()].settle;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        disabled={pending}
        onClick={() => start(async () => {
          try {
            const r = await settleNow();
            setMsg(r.checked === 0 ? a.none : a.summary(r.checked, r.settled, r.flagged));
          } catch {
            setMsg(a.failed);
          }
        })}
        className="press h-12 rounded-full bg-accent px-6 font-semibold text-on-accent"
      >
        {pending ? a.pending : a.button}
      </button>
      {msg && <p className="text-sm font-semibold text-ink-2" aria-live="polite">{msg}</p>}
    </div>
  );
}
