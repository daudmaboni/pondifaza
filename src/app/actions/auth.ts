"use server";

import { redirect } from "next/navigation";
import { checkOtp, comparePin, endSession, hashPin, sendOtp, startSession } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { normalizePhone } from "@/lib/format";
import { ADMIN_PHONES, PIN_LOCK_MINUTES, PIN_MAX_ATTEMPTS } from "@/lib/config";
import { getT } from "@/lib/lang";

/** Form state is returned per field so each error sits under the exact field that needs fixing. */
export type SignupState = {
  errors?: Partial<Record<"name" | "phone" | "pin" | "pin2" | "form", string>>;
};

const safeNext = (n: FormDataEntryValue | null) => {
  const v = typeof n === "string" ? n : "/";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
};

const weakPin = (pin: string) => /^(\d)\1{3}$/.test(pin) || ["1234", "4321", "0000"].includes(pin);

/** Two-step sign-up / PIN reset with an SMS code (used when an SMS provider is set). */
export type CodeState = {
  step: "details" | "code";
  phone?: string;
  name?: string;
  demoCode?: string;
  errors?: Partial<Record<"name" | "phone" | "code" | "pin" | "pin2" | "form", string>>;
};

/** Step 1: check the details and send a 6-digit code by SMS. */
export async function requestCode(_: CodeState, fd: FormData): Promise<CodeState> {
  const t = await getT();
  const mode = fd.get("mode") === "reset" ? "reset" : "signup";
  const name = String(fd.get("name") ?? "").trim();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const errors: CodeState["errors"] = {};
  if (mode === "signup" && (name.length < 2 || name.length > 40)) errors.name = t.errors.name;
  if (!phone) errors.phone = t.errors.phone;
  if (Object.keys(errors).length) return { step: "details", name, errors };

  const existing = await getStore().getUserByPhone(phone!);
  if (mode === "signup" && existing) return { step: "details", name, errors: { phone: t.errors.phoneTaken } };
  if (mode === "reset" && !existing) return { step: "details", errors: { phone: t.errors.noAccount } };

  const sent = await sendOtp(phone!);
  if (!sent.ok) return { step: "details", name, errors: { form: sent.error } };
  return { step: "code", phone: phone!, name, demoCode: sent.demoCode };
}

/** Step 2: check the code, save the new PIN, log in. Creates the account on sign-up. */
export async function verifyCode(_: CodeState, fd: FormData): Promise<CodeState> {
  const t = await getT();
  const mode = fd.get("mode") === "reset" ? "reset" : "signup";
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const name = String(fd.get("name") ?? "").trim().slice(0, 40);
  const code = String(fd.get("code") ?? "").replace(/\D/g, "");
  const pin = String(fd.get("pin") ?? "");
  const pin2 = String(fd.get("pin2") ?? "");
  if (!phone) return { step: "code", errors: { form: t.errors.restart } };
  const keep = { step: "code" as const, phone, name };
  const errors: CodeState["errors"] = {};
  if (code.length !== 6) errors.code = t.errors.code6;
  if (!/^\d{4}$/.test(pin)) errors.pin = t.errors.pin4;
  else if (weakPin(pin)) errors.pin = t.errors.weakPin;
  else if (pin !== pin2) errors.pin2 = t.errors.pinMismatch;
  if (Object.keys(errors).length) return { ...keep, errors };

  const ok = await checkOtp(phone, code);
  if (!ok.ok) return { ...keep, errors: { code: ok.error } };

  const store = getStore();
  let user = await store.getUserByPhone(phone);
  if (mode === "signup") {
    if (user) return { ...keep, errors: { form: t.errors.phoneTaken } };
    user = await store.createUser({ name: name.length >= 2 ? name : "Mteja", phone, isAdmin: ADMIN_PHONES.includes(phone) });
  } else if (!user) {
    return { ...keep, errors: { form: t.errors.noAccount } };
  }
  await store.updateUser(user.id, { pinHash: await hashPin(pin), failedPins: 0, lockedUntil: null });
  await store.audit({ actorId: user.id, action: mode === "signup" ? "user.signup" : "user.pin_reset", entity: "user", entityId: user.id });
  await startSession(user.id);
  redirect(safeNext(fd.get("next")));
}

/**
 * One-step sign-up: name + WhatsApp number + PIN, logged in straight away.
 * Only used when no SMS provider is set (otherwise sign-up goes through requestCode/verifyCode).
 */
export async function signup(_: SignupState, fd: FormData): Promise<SignupState> {
  const t = await getT();
  const name = String(fd.get("name") ?? "").trim();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const pin = String(fd.get("pin") ?? "");
  const pin2 = String(fd.get("pin2") ?? "");
  const errors: SignupState["errors"] = {};
  if (name.length < 2 || name.length > 40) errors.name = t.errors.name;
  if (!phone) errors.phone = t.errors.phone;
  if (!/^\d{4}$/.test(pin)) errors.pin = t.errors.pin4;
  else if (weakPin(pin)) errors.pin = t.errors.weakPin;
  else if (pin !== pin2) errors.pin2 = t.errors.pinMismatch;
  if (Object.keys(errors).length) return { errors };

  const store = getStore();
  if (await store.getUserByPhone(phone!)) return { errors: { phone: t.errors.phoneTaken } };

  const user = await store.createUser({ name, phone: phone!, isAdmin: ADMIN_PHONES.includes(phone!) });
  await store.updateUser(user.id, { pinHash: await hashPin(pin), failedPins: 0, lockedUntil: null });
  await store.audit({ actorId: user.id, action: "user.signup", entity: "user", entityId: user.id });
  await startSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export type LoginState = { errors?: Partial<Record<"phone" | "pin" | "form", string>> };

export async function loginWithPin(_: LoginState, fd: FormData): Promise<LoginState> {
  const t = await getT();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const pin = String(fd.get("pin") ?? "");
  if (!phone) return { errors: { phone: t.errors.phone } };
  if (!/^\d{4}$/.test(pin)) return { errors: { pin: t.errors.pin4 } };

  const store = getStore();
  const user = await store.getUserByPhone(phone);
  if (!user || !user.pinHash) return { errors: { form: t.errors.wrongPin } };
  // Admins with a password must use it: a 4-digit PIN is too weak for the account that confirms payments.
  if (user.isAdmin && user.passwordHash) {
    return { errors: { form: t.errors.adminUsePassword } };
  }
  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    return { errors: { form: t.errors.locked(PIN_LOCK_MINUTES) } };
  }
  if (!(await comparePin(pin, user.pinHash))) {
    const failed = user.failedPins + 1;
    const lock = failed >= PIN_MAX_ATTEMPTS;
    await store.updateUser(user.id, {
      failedPins: lock ? 0 : failed,
      lockedUntil: lock ? new Date(Date.now() + PIN_LOCK_MINUTES * 60_000).toISOString() : null,
    });
    return { errors: { form: lock ? t.errors.lockedNow(PIN_MAX_ATTEMPTS, PIN_LOCK_MINUTES) : t.errors.triesLeft(PIN_MAX_ATTEMPTS - failed) } };
  }
  await store.updateUser(user.id, { failedPins: 0, lockedUntil: null });
  await startSession(user.id);
  redirect(safeNext(fd.get("next")));
}

export type AdminLoginState = { errors?: Partial<Record<"phone" | "password" | "form", string>> };

/** Admin login with phone + full password. Same lockout as the PIN; every login is audited. */
export async function loginAdmin(_: AdminLoginState, fd: FormData): Promise<AdminLoginState> {
  const t = await getT();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const password = String(fd.get("password") ?? "");
  if (!phone) return { errors: { phone: t.errors.phone } };
  if (!password) return { errors: { password: t.errors.passwordEmpty } };

  const store = getStore();
  const user = await store.getUserByPhone(phone);
  // One message for every failure so nobody can learn which numbers are admins.
  const denied = t.errors.wrongPassword;
  if (!user || !user.isAdmin || !user.passwordHash) return { errors: { form: denied } };
  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    return { errors: { form: t.errors.lockedAdmin(PIN_LOCK_MINUTES) } };
  }
  if (!(await comparePin(password, user.passwordHash))) {
    const failed = user.failedPins + 1;
    const lock = failed >= PIN_MAX_ATTEMPTS;
    await store.updateUser(user.id, {
      failedPins: lock ? 0 : failed,
      lockedUntil: lock ? new Date(Date.now() + PIN_LOCK_MINUTES * 60_000).toISOString() : null,
    });
    await store.audit({ actorId: user.id, action: lock ? "admin.login_locked" : "admin.login_failed", entity: "user", entityId: user.id });
    return { errors: { form: lock ? t.errors.lockedNowPassword(PIN_MAX_ATTEMPTS, PIN_LOCK_MINUTES) : t.errors.triesLeftPassword(PIN_MAX_ATTEMPTS - failed) } };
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
