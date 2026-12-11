"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPin, requireAdmin } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { runSettlement } from "@/lib/engine";
import { PLANS } from "@/lib/config";
import { PAY_NETWORKS } from "@/lib/types";
import { assertHalfLine } from "@/lib/settle";
import { tzDate } from "@/lib/format";
import { sendBulkSms, sendSms } from "@/lib/sms";
import { smsText } from "@/lib/smsText";
import { getLang } from "@/lib/lang";
import { adminDict } from "@/lib/i18n-admin";

const errs = async () => adminDict[await getLang()].errors;

// Every admin action checks the session itself: a server action is a public
// endpoint, so hiding the button is not enough.

const selection = z.discriminatedUnion("market", [
  z.object({ market: z.literal("1x2"), outcome: z.enum(["home", "draw", "away"]) }),
  z.object({ market: z.literal("dc"), outcome: z.enum(["1X", "X2", "12"]) }),
  z.object({ market: z.literal("ou"), side: z.enum(["over", "under"]), line: z.number() }),
  z.object({ market: z.literal("btts"), outcome: z.enum(["yes", "no"]) }),
  z.object({ market: z.literal("dnb"), outcome: z.enum(["home", "away"]) }),
  z.object({ market: z.literal("team_ou"), team: z.enum(["home", "away"]), side: z.enum(["over", "under"]), line: z.number() }),
]);

const slipInput = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tier: z.enum(["free", "vip"]),
  picks: z.array(z.object({
    fixtureId: z.number().int().positive(),
    league: z.string().min(1),
    home: z.string().min(1),
    away: z.string().min(1),
    kickoffAt: z.string().datetime(),
    selection,
    odds: z.number().gt(1).lt(100),
  })).min(1).max(10),
});

export type PublishResult = { ok: true } | { ok: false; error: string };
export type PublishSlipResult = { ok: true; smsSent?: number; smsFailed?: number } | { ok: false; error: string };

export async function publishSlip(json: string, notifyVip = false): Promise<PublishSlipResult> {
  const admin = await requireAdmin();
  const e = await errs();
  const parsed = slipInput.safeParse(JSON.parse(json));
  if (!parsed.success) return { ok: false, error: e.slipIncomplete };
  const input = parsed.data;

  const now = Date.now();
  for (const p of input.picks) {
    if (new Date(p.kickoffAt).getTime() <= now) return { ok: false, error: e.started(`${p.home} vs ${p.away}`) };
    if ("line" in p.selection) {
      try { assertHalfLine(p.selection.line); } catch { return { ok: false, error: e.halfLines }; }
    }
  }
  if (new Set(input.picks.map((p) => p.fixtureId)).size !== input.picks.length) {
    return { ok: false, error: e.duplicate };
  }
  if (input.date < tzDate()) return { ok: false, error: e.pastDate };

  const store = getStore();
  const slip = await store.createSlip(input, admin.id);
  await store.audit({ actorId: admin.id, action: "slip.published", entity: "slip", entityId: slip.id, after: input });
  revalidatePath("/");

  // VIP alert: one SMS to every active VIP member. The slip is live even if the SMS fails.
  if (input.tier === "vip" && notifyVip) {
    try {
      const totalOdds = input.picks.reduce((a, p) => a * p.odds, 1);
      const phones = await store.activeVipPhones();
      const r = await sendBulkSms(phones, smsText.vipSlip(input.date, input.picks.length, totalOdds));
      await store.audit({ actorId: admin.id, action: "sms.vip_alert", entity: "slip", entityId: slip.id, after: r });
      return { ok: true, smsSent: r.sent, smsFailed: r.failed };
    } catch (e) {
      console.error("VIP alert SMS failed", e);
      return { ok: true, smsSent: 0, smsFailed: -1 };
    }
  }
  return { ok: true };
}

export async function confirmPayment(paymentId: string): Promise<PublishResult> {
  const admin = await requireAdmin();
  const store = getStore();
  const pay = (await store.listPayments("pending")).find((p) => p.id === paymentId);
  if (!pay) return { ok: false, error: (await errs()).paymentHandled };
  const sub = await store.confirmPayment(paymentId, admin.id, PLANS[pay.plan].days);
  await store.audit({ actorId: admin.id, action: "payment.confirmed", entity: "payment", entityId: paymentId, after: { endsAt: sub.endsAt } });
  try {
    await sendSms(pay.userPhone, smsText.vipActive(sub.endsAt));
  } catch (e) {
    console.error("VIP SMS failed", e); // VIP is active even if the SMS fails.
  }
  // No revalidate here: the row confirms in place; the list refreshes on next visit.
  return { ok: true };
}

export async function rejectPayment(paymentId: string, note: string): Promise<PublishResult> {
  const admin = await requireAdmin();
  const store = getStore();
  await store.rejectPayment(paymentId, admin.id, note.slice(0, 200) || "Hatukuona muamala huu kwenye malipo yetu.");
  await store.audit({ actorId: admin.id, action: "payment.rejected", entity: "payment", entityId: paymentId, reason: note });
  return { ok: true };
}

const payMethodInput = z.object({
  id: z.string().uuid().optional(),
  network: z.enum(PAY_NETWORKS),
  number: z.string().trim().min(3).max(20),
  accountName: z.string().trim().min(2).max(60),
  enabled: z.boolean(),
});

/** Add or edit a number customers pay to. */
export async function savePayMethod(input: unknown): Promise<PublishResult> {
  const admin = await requireAdmin();
  const parsed = payMethodInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: adminDict[await getLang()].payments.invalid };
  const store = getStore();
  const m = await store.savePayMethod({ ...parsed.data, accountName: parsed.data.accountName.toUpperCase() });
  await store.audit({ actorId: admin.id, action: parsed.data.id ? "pay_method.updated" : "pay_method.added", entity: "pay_method", entityId: m.id, after: m });
  revalidatePath("/admin/malipo");
  revalidatePath("/lipa");
  return { ok: true };
}

export async function deletePayMethod(id: string): Promise<PublishResult> {
  const admin = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Bad id" };
  const store = getStore();
  await store.deletePayMethod(id);
  await store.audit({ actorId: admin.id, action: "pay_method.deleted", entity: "pay_method", entityId: id });
  revalidatePath("/admin/malipo");
  revalidatePath("/lipa");
  return { ok: true };
}

export async function resolvePick(pickId: string, state: "won" | "lost" | "void", reason: string): Promise<PublishResult> {
  const admin = await requireAdmin();
  if (reason.trim().length < 3) return { ok: false, error: (await errs()).reasonNeeded };
  const store = getStore();
  const flagged = (await store.listFlaggedPicks()).find((p) => p.id === pickId);
  if (!flagged) return { ok: false, error: (await errs()).pickResolved };
  await store.setPickResult(pickId, { state, homeGoals: flagged.homeGoals, awayGoals: flagged.awayGoals });
  await store.flagPick(pickId, reason.trim());
  await store.recomputeSlip(flagged.slipId);
  await store.audit({ actorId: admin.id, action: "pick.resolved_by_admin", entity: "pick", entityId: pickId, before: { state: "pending", flag: flagged.reviewReason }, after: { state }, reason });
  return { ok: true };
}

export async function settleNow() {
  await requireAdmin();
  const r = await runSettlement();
  revalidatePath("/admin");
  return r;
}

export async function grantVip(userId: string, days: number): Promise<PublishResult> {
  const admin = await requireAdmin();
  if (![1, 7, 30].includes(days)) return { ok: false, error: (await errs()).badDays };
  const store = getStore();
  const sub = await store.grantVip(userId, admin.id, days);
  await store.audit({ actorId: admin.id, action: "vip.granted", entity: "user", entityId: userId, after: { days, endsAt: sub.endsAt } });
  const user = await store.getUserById(userId);
  if (user) {
    try {
      await sendSms(user.phone, smsText.vipGranted(sub.endsAt));
    } catch (e) {
      console.error("VIP grant SMS failed", e); // VIP is active even if the SMS fails.
    }
  }
  return { ok: true };
}

/**
 * "Forgot PIN" without SMS: the customer asks on WhatsApp, the admin sets a
 * random temporary PIN here and sends it back. Logged in the audit trail.
 */
export async function resetUserPin(userId: string): Promise<{ ok: true; pin: string } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const store = getStore();
  let pin = "";
  do pin = String(randomInt(0, 10000)).padStart(4, "0");
  while (/^(\d)\1{3}$/.test(pin) || ["1234", "4321", "0000"].includes(pin));
  await store.updateUser(userId, { pinHash: await hashPin(pin), failedPins: 0, lockedUntil: null });
  await store.audit({ actorId: admin.id, action: "user.pin_reset_by_admin", entity: "user", entityId: userId });
  return { ok: true, pin };
}
