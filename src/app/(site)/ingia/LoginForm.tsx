"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { loginWithPin, type LoginState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { normalizePhone } from "@/lib/format";
import { useT } from "@/components/LangProvider";

const input = "h-[54px] w-full rounded-xl border-[1.5px] border-line-strong bg-card px-4 text-[17px] font-semibold outline-pitch aria-[invalid=true]:border-danger";

export function LoginForm({ next }: { next: string }) {
  const t = useT();
  const [state, action] = useActionState<LoginState, FormData>(loginWithPin, {});
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const e = state.errors ?? {};

  // Remember the phone on this device so returning users only type the PIN (Glide: ask once).
  useEffect(() => {
    try {
      const saved = localStorage.getItem("pf_phone");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read device memory once after mount
      if (saved) setPhone(saved);
    } catch {}
  }, []);

  return (
    <form action={(fd) => { try { localStorage.setItem("pf_phone", phone); } catch {} return action(fd); }} className="flex flex-col gap-3.5">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="phone" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.common.phoneLabel}</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={(ev) => setPhone(ev.target.value)}
          aria-invalid={Boolean(e.phone)} className={input} placeholder="0712 345 678" />
        {e.phone && <p className="mt-1.5 text-[13px] font-semibold text-danger">{e.phone}</p>}
      </div>
      <div>
        <label htmlFor="pin" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.login.pinLabel}</label>
        <input id="pin" name="pin" type="password" inputMode="numeric" maxLength={4} value={pin}
          onChange={(ev) => setPin(ev.target.value.replace(/\D/g, ""))} aria-invalid={Boolean(e.pin)}
          className={`${input} text-center tracking-[14px]`} placeholder="••••" />
        {e.pin && <p className="mt-1.5 text-[13px] font-semibold text-danger">{e.pin}</p>}
      </div>
      {e.form && <p className="rounded-xl bg-lost-soft px-3 py-2 text-sm font-semibold text-lost">{e.form}</p>}
      <SubmitButton disabled={!normalizePhone(phone) || pin.length !== 4} pendingLabel={t.login.pending}>{t.login.submit}</SubmitButton>
      <p className="text-center text-[13px] text-muted">
        <Link href="/jisajili?mode=reset" className="tap font-semibold text-pitch">{t.login.forgotPin}</Link>
      </p>
    </form>
  );
}
