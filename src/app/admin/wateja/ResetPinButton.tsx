"use client";

import { useState, useTransition } from "react";
import { resetUserPin } from "@/app/actions/admin";
import { useLang } from "@/components/LangProvider";
import { adminDict } from "@/lib/i18n-admin";

/** "Forgot PIN" without SMS: make a temporary PIN and send it to the customer on WhatsApp. */
export function ResetPinButton({ userId, name, phone }: { userId: string; name: string; phone: string }) {
  const [pending, start] = useTransition();
  const [pin, setPin] = useState<string | null>(null);
  const a = adminDict[useLang()].customers;

  if (pin) {
    const wa = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(a.pinWaMessage(pin))}`;
    return (
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-ground px-3 py-1.5 font-mono text-sm font-semibold">{a.newPin(pin)}</span>
        <a href={wa} target="_blank" rel="noreferrer" className="press flex h-10 items-center rounded-full bg-won px-4 text-sm font-semibold text-white">
          {a.sendOnWa}
        </a>
      </div>
    );
  }
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!confirm(a.resetPinConfirm(name))) return;
        start(async () => { const r = await resetUserPin(userId); if (r.ok) setPin(r.pin); });
      }}
      className="press h-10 rounded-full bg-ground px-4 text-sm font-semibold text-ink"
    >
      {a.resetPin}
    </button>
  );
}
