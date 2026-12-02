import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { getT } from "./lang";
import { getStore } from "./store";
import { DEMO_MODE, OTP_MAX_ATTEMPTS, OTP_MINUTES, SESSION_DAYS } from "./config";
import { sendSms, smsConfigured } from "./sms";
import type { User } from "./types";

/**
 * Login design (from the MVP review):
 * - An SMS code proves the phone number once, at sign-up and when the PIN is forgotten.
 * - The 4-digit PIN only unlocks the account again on a phone, and locks after 5 wrong tries.
 * - The session is a signed, httpOnly cookie that lasts 90 days, so most people never log in twice.
 * We sign our own session (instead of Supabase Auth) because Supabase Auth has
 * no PIN login, and keeping auth in one place keeps it easy to reason about.
 */

const COOKIE = "pf_session";

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s) {
    if (!DEMO_MODE) throw new Error("SESSION_SECRET is required in production");
    return new TextEncoder().encode("demo-only-secret-do-not-use-in-production-0123456789");
  }
  return new TextEncoder().encode(s);
}

export async function startSession(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

// Wrapped in React cache(): the layout, the page and the top bar all ask
// "who is this?" on every tap. Without the cache each one made its own trip to
// the database (up to 6 per tap), which made every button feel slow.
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.sub ? await getStore().getUserById(payload.sub) : null;
  } catch {
    return null;
  }
});

export async function requireUser(next = "/"): Promise<User> {
  const u = await currentUser();
  if (!u) redirect(`/ingia?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/ingia/admin");
  if (!u.isAdmin) redirect("/");
  return u;
}

/** Is this user's VIP active right now? Returns the end date or null. */
export async function vipUntil(user: User | null): Promise<string | null> {
  return user ? vipEndsAtCached(user.id) : null;
}
const vipEndsAtCached = cache((userId: string) => getStore().vipEndsAt(userId));

// --- OTP ---------------------------------------------------------------------

function hashCode(phone: string, code: string) {
  return createHmac("sha256", secret()).update(`${phone}:${code}`).digest("hex");
}

export type OtpSendResult = { ok: true; demoCode?: string } | { ok: false; error: string };

export async function sendOtp(phone: string): Promise<OtpSendResult> {
  const t = await getT();
  const store = getStore();
  const existing = await store.getOtp(phone);
  if (existing && Date.now() - new Date(existing.sentAt).getTime() < 60_000) {
    return { ok: false, error: t.errors.waitCode };
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await store.saveOtp({
    phone, codeHash: hashCode(phone, code), attempts: 0, sentAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + OTP_MINUTES * 60_000).toISOString(),
  });
  if (!smsConfigured && !DEMO_MODE) {
    return { ok: false, error: t.errors.smsOff };
  }
  try {
    await sendSms(phone, t.sms.code(code, OTP_MINUTES));
  } catch (e) {
    // Don't crash the page, and drop the saved code so the person can retry right away.
    console.error(e);
    await store.deleteOtp(phone);
    return { ok: false, error: t.errors.smsFailed };
  }
  // In demo mode there is no real SMS, so the code is shown on screen instead.
  return smsConfigured ? { ok: true } : { ok: true, demoCode: code };
}

export async function checkOtp(phone: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const t = await getT();
  const store = getStore();
  const otp = await store.getOtp(phone);
  if (!otp) return { ok: false, error: t.errors.requestNewCode };
  if (new Date(otp.expiresAt) < new Date()) return { ok: false, error: t.errors.codeExpired };
  if (otp.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, error: t.errors.codeTooMany };
  const a = Buffer.from(otp.codeHash, "hex");
  const b = Buffer.from(hashCode(phone, code), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await store.bumpOtpAttempts(phone);
    return { ok: false, error: t.errors.codeWrong };
  }
  await store.deleteOtp(phone);
  return { ok: true };
}

export const hashPin = (pin: string) => bcrypt.hash(pin, 10);
export const comparePin = (pin: string, hash: string) => bcrypt.compare(pin, hash);
