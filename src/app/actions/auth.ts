"use server";

import { redirect } from "next/navigation";
import { checkOtp, comparePin, endSession, hashPin, sendOtp, startSession } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { normalizePhone } from "@/lib/format";
import { ADMIN_PHONES, PIN_LOCK_MINUTES, PIN_MAX_ATTEMPTS } from "@/lib/config";

/**
 * Form state is returned per field so each error sits under the exact field
 * that needs fixing (Glide: point at the fix, never a generic error on top).
 */
export type AuthState = {
  step: "details" | "code";
  phone?: string;
  name?: string;
  demoCode?: string;
  errors?: Partial<Record<"name" | "phone" | "code" | "pin" | "form", string>>;
};

const safeNext = (n: FormDataEntryValue | null) => {
  const v = typeof n === "string" ? n : "/";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
};

/** Step 1 of sign-up / PIN reset: check the details and send an SMS code. */
export async function requestCode(_: AuthState, fd: FormData): Promise<AuthState> {
  const mode = fd.get("mode") === "reset" ? "reset" : "signup";
  const name = String(fd.get("name") ?? "").trim();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const errors: AuthState["errors"] = {};
  if (mode === "signup" && (name.length < 2 || name.length > 40)) errors.name = "Andika jina lako (herufi 2 hadi 40).";
  if (!phone) errors.phone = "Namba si sahihi. Mfano: 0712 345 678";
  if (Object.keys(errors).length) return { step: "details", name, errors };

  const existing = await getStore().getUserByPhone(phone!);
  if (mode === "signup" && existing) {
    return { step: "details", name, errors: { phone: "Namba hii tayari ina akaunti. Ingia kwa PIN, au bonyeza 'Nimesahau PIN'." } };
  }
  if (mode === "reset" && !existing) {
    return { step: "details", errors: { phone: "Hakuna akaunti yenye namba hii. Jisajili kwanza." } };
  }

  const sent = await sendOtp(phone!);
  if (!sent.ok) return { step: "details", name, errors: { form: sent.error } };
  return { step: "code", phone: phone!, name, demoCode: sent.demoCode };
}

/** Step 2: check the SMS code, save the PIN, and log in. */
export async function verifyCode(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const name = String(fd.get("name") ?? "").trim().slice(0, 40);
  if (!phone) return { step: "code", errors: { code: "Anza upya: namba haijapatikana." } };
  const code = String(fd.get("code") ?? "").replace(/\D/g, "");
  const pin = String(fd.get("pin") ?? "");
  const errors: AuthState["errors"] = {};
  if (code.length !== 6) errors.code = "Code ina tarakimu 6.";
  if (!/^\d{4}$/.test(pin)) errors.pin = "PIN ni tarakimu 4.";
  else if (/^(\d)\1{3}$/.test(pin) || ["1234", "4321", "0000"].includes(pin)) errors.pin = "Chagua PIN isiyo rahisi kukisia.";
  if (Object.keys(errors).length) return { step: "code", errors };

  const ok = await checkOtp(phone, code);
  if (!ok.ok) return { step: "code", errors: { code: ok.error } };

  const store = getStore();
  let user = await store.getUserByPhone(phone);
  if (!user) user = await store.createUser({ name: name.length >= 2 ? name : "Mteja", phone, isAdmin: ADMIN_PHONES.includes(phone) });
  await store.updateUser(user.id, { pinHash: await hashPin(pin), failedPins: 0, lockedUntil: null });
  await store.audit({ actorId: user.id, action: name ? "user.signup" : "user.pin_reset", entity: "user", entityId: user.id });
  await startSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export type LoginState = { errors?: Partial<Record<"phone" | "pin" | "form", string>> };

export async function loginWithPin(_: LoginState, fd: FormData): Promise<LoginState> {
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const pin = String(fd.get("pin") ?? "");
  if (!phone) return { errors: { phone: "Namba si sahihi. Mfano: 0712 345 678" } };
  if (!/^\d{4}$/.test(pin)) return { errors: { pin: "PIN ni tarakimu 4." } };

  const store = getStore();
  const user = await store.getUserByPhone(phone);
  if (!user || !user.pinHash) return { errors: { form: "Namba au PIN si sahihi." } };
  // Admins with a password must use it: a 4-digit PIN is too weak for the account that confirms payments.
  if (user.isAdmin && user.passwordHash) {
    return { errors: { form: "Hii ni akaunti ya admin. Ingia kwa password kwenye ukurasa wa admin." } };
  }
  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    return { errors: { form: `Akaunti imefungwa kwa muda. Jaribu baada ya dakika ${PIN_LOCK_MINUTES}, au weka PIN mpya.` } };
  }
  if (!(await comparePin(pin, user.pinHash))) {
    const failed = user.failedPins + 1;
    const lock = failed >= PIN_MAX_ATTEMPTS;
    await store.updateUser(user.id, {
      failedPins: lock ? 0 : failed,
      lockedUntil: lock ? new Date(Date.now() + PIN_LOCK_MINUTES * 60_000).toISOString() : null,
    });
    return { errors: { form: lock ? `PIN imekosewa mara ${PIN_MAX_ATTEMPTS}. Akaunti imefungwa dakika ${PIN_LOCK_MINUTES}.` : `Namba au PIN si sahihi. Majaribio ${PIN_MAX_ATTEMPTS - failed} yamebaki.` } };
  }
  await store.updateUser(user.id, { failedPins: 0, lockedUntil: null });
  await startSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export type AdminLoginState = { errors?: Partial<Record<"phone" | "password" | "form", string>> };

/** Admin login with phone + full password. Same lockout as the PIN; every login is audited. */
export async function loginAdmin(_: AdminLoginState, fd: FormData): Promise<AdminLoginState> {
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const password = String(fd.get("password") ?? "");
  if (!phone) return { errors: { phone: "Namba si sahihi. Mfano: 0712 345 678" } };
  if (!password) return { errors: { password: "Weka password." } };

  const store = getStore();
  const user = await store.getUserByPhone(phone);
  // One message for every failure so nobody can learn which numbers are admins.
  const denied = "Namba au password si sahihi.";
  if (!user || !user.isAdmin || !user.passwordHash) return { errors: { form: denied } };
  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    return { errors: { form: `Akaunti imefungwa kwa muda. Jaribu baada ya dakika ${PIN_LOCK_MINUTES}.` } };
  }
  if (!(await comparePin(password, user.passwordHash))) {
    const failed = user.failedPins + 1;
    const lock = failed >= PIN_MAX_ATTEMPTS;
    await store.updateUser(user.id, {
      failedPins: lock ? 0 : failed,
      lockedUntil: lock ? new Date(Date.now() + PIN_LOCK_MINUTES * 60_000).toISOString() : null,
    });
    await store.audit({ actorId: user.id, action: lock ? "admin.login_locked" : "admin.login_failed", entity: "user", entityId: user.id });
    return { errors: { form: lock ? `Password imekosewa mara ${PIN_MAX_ATTEMPTS}. Akaunti imefungwa dakika ${PIN_LOCK_MINUTES}.` : `${denied} Majaribio ${PIN_MAX_ATTEMPTS - failed} yamebaki.` } };
  }
  await store.updateUser(user.id, { failedPins: 0, lockedUntil: null });
  await store.audit({ actorId: user.id, action: "admin.login", entity: "user", entityId: user.id });
  await startSession(user.id);
  const next = safeNext(fd.get("next"));
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logout() {
  await endSession();
  redirect("/");
}
