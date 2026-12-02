"use client";

import { useActionState, useState } from "react";
import { signup, type SignupState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { CheckIcon } from "@/components/icons";
import { normalizePhone } from "@/lib/format";
import { useT } from "@/components/LangProvider";

const input =
  "h-[54px] w-full rounded-xl border-[1.5px] border-line-strong bg-card px-4 text-[17px] font-semibold outline-pitch aria-[invalid=true]:border-danger";

function FieldError({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={id} className="mt-1.5 text-[13px] font-semibold text-danger">{msg}</p> : null;
}

/** One step: name + WhatsApp number + PIN → logged in. No SMS code. */
export function SignupForm({ next }: { next: string }) {
  const t = useT();
  const [state, action] = useActionState<SignupState, FormData>(signup, {});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");

  const nameOk = name.trim().length >= 2 && name.trim().length <= 40;
  const phoneOk = normalizePhone(phone) !== null;
  const errs = state.errors ?? {};

  return (
    <form
      action={(fd) => { try { localStorage.setItem("pf_phone", phone); } catch {} return action(fd); }}
      className="flex flex-col gap-3.5"
    >
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="name" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.signup.nameLabel}</label>
        <div className="relative">
          <input id="name" name="name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errs.name)} aria-describedby="name-err" className={input} placeholder={t.signup.namePlaceholder} />
          {nameOk && <CheckIcon size={18} className="absolute top-1/2 right-4 -translate-y-1/2 text-won" />}
        </div>
        <FieldError id="name-err" msg={errs.name} />
      </div>
      <div>
        <label htmlFor="phone" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.signup.whatsappLabel}</label>
        <div className="relative">
          <input id="phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(errs.phone)} aria-describedby="phone-err" className={input} placeholder="0712 345 678" />
          {phoneOk && <CheckIcon size={18} className="absolute top-1/2 right-4 -translate-y-1/2 text-won" />}
        </div>
        <FieldError id="phone-err" msg={errs.phone} />
      </div>
      <div>
        <label htmlFor="pin" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.signup.newPinLabel}</label>
        <input id="pin" name="pin" type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} aria-invalid={Boolean(errs.pin)} aria-describedby="pin-err"
          className={`${input} text-center tracking-[14px]`} placeholder="••••" />
        <FieldError id="pin-err" msg={errs.pin} />
      </div>
      <div>
        <label htmlFor="pin2" className="mb-1.5 block text-[13px] font-semibold text-ink-2">{t.signup.repeatPinLabel}</label>
        <input id="pin2" name="pin2" type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} value={pin2}
          onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} aria-invalid={Boolean(errs.pin2)} aria-describedby="pin2-err"
          className={`${input} text-center tracking-[14px]`} placeholder="••••" />
        <FieldError id="pin2-err" msg={errs.pin2} />
      </div>
      {errs.form && <p className="rounded-xl bg-lost-soft px-3 py-2 text-sm font-semibold text-lost">{errs.form}</p>}
      <SubmitButton disabled={!nameOk || !phoneOk || pin.length !== 4 || pin2.length !== 4} pendingLabel={t.signup.creating}>
        {t.signup.create}
      </SubmitButton>
    </form>
  );
}
