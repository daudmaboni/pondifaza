"use client";

import { useState, useTransition } from "react";
import { resolvePick } from "@/app/actions/admin";
import { inputCls } from "../ui";

/** A human decision on an unusual match. The reason is saved and shown publicly. */
export function ResolveForm({ pickId, suggested }: { pickId: string; suggested: string }) {
  const [reason, setReason] = useState(suggested);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const act = (state: "won" | "lost" | "void") =>
    start(async () => {
      const r = await resolvePick(pickId, state, reason);
      setMsg(r.ok ? { ok: true, text: `Imewekwa: ${state}` } : { ok: false, text: r.error });
    });

  if (msg?.ok) return <p className="text-sm font-semibold text-won">✓ {msg.text}</p>;
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[13px] font-semibold text-ink-2" htmlFor={`r-${pickId}`}>Sababu (itaonekana kwenye rekodi)</label>
      <input id={`r-${pickId}`} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
      <div className="flex gap-2">
        <button disabled={pending} onClick={() => act("void")} className="press h-12 flex-1 rounded-full bg-accent font-semibold text-white">Void</button>
        <button disabled={pending} onClick={() => act("won")} className="press h-12 rounded-full bg-won-soft px-5 font-semibold text-won">Imeshinda</button>
        <button disabled={pending} onClick={() => act("lost")} className="press h-12 rounded-full bg-lost-soft px-5 font-semibold text-lost">Imeliwa</button>
      </div>
      {msg && !msg.ok && <p className="text-sm font-semibold text-lost">{msg.text}</p>}
    </div>
  );
}
