"use client";

import { useActionState, useEffect, useState } from "react";
import { loginAdmin, type AdminLoginState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { normalizePhone } from "@/lib/format";
import { useT } from "@/components/LangProvider";

const input = "h-[54px] w-full rounded-xl border-[1.5px] border-line-strong bg-card px-4 text-[17px] font-semibold outline-pitch aria-[invalid=true]:border-danger";

export function AdminLoginForm() {
  const t = useT();
  const [state, action] = useActionState<AdminLoginState, FormData>(loginAdmin, {});
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const e = state.errors ?? {};

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pf_phone");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read device memory once after mount
      if (saved) setPhone(saved);
    } catch {}
  }, []);

  return (
    <form action={(fd) => { try { localStorage.setItem("pf_phone", phone); } catch {} return action(fd); }} className="flex flex-col gap-3.5">
      <div>
        <label htmlFor="phone" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.common.phoneLabel}</label>
        <input id="phone" name="phone" type="tel" autoComplete="username" value={phone} onChange={(ev) => setPhone(ev.target.value)}
          aria-invalid={Boolean(e.phone)} className={input} placeholder="0712 345 678" />
        {e.phone && <p className="mt-1.5 text-[13px] font-semibold text-danger">{e.phone}</p>}
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.adminLogin.password}</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password"
            autoCapitalize="off" autoCorrect="off" spellCheck={false} value={password}
            onChange={(ev) => setPassword(ev.target.value)} aria-invalid={Boolean(e.password)} className={`${input} pr-20`} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show}
            className="press absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-3 py-2 text-[13px] font-semibold text-pitch">
            {show ? t.adminLogin.hide : t.adminLogin.show}
          </button>
        </div>
        {e.password && <p className="mt-1.5 text-[13px] font-semibold text-danger">{e.password}</p>}
      </div>
      {e.form && <p role="alert" className="rounded-xl bg-lost-soft px-3 py-2 text-sm font-semibold text-lost">{e.form}</p>}
      <SubmitButton disabled={!normalizePhone(phone) || password.length === 0} pendingLabel={t.login.pending}>{t.adminLogin.submit}</SubmitButton>
    </form>
  );
}
