"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { runSettlement } from "@/lib/engine";
import { PLANS } from "@/lib/config";
import { assertHalfLine } from "@/lib/settle";
import { tzDate } from "@/lib/format";
import { sendSms } from "@/lib/sms";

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

export async function publishSlip(json: string): Promise<PublishResult> {
  const admin = await requireAdmin();
  const parsed = slipInput.safeParse(JSON.parse(json));
  if (!parsed.success) return { ok: false, error: "Taarifa za mkeka si kamili." };
  const input = parsed.data;

  const now = Date.now();
  for (const p of input.picks) {
    if (new Date(p.kickoffAt).getTime() <= now) return { ok: false, error: `${p.home} vs ${p.away} imeshaanza. Pick lazima iwekwe kabla ya mechi.` };
    if ("line" in p.selection) {
      try { assertHalfLine(p.selection.line); } catch { return { ok: false, error: "Tumia line za nusu tu (0.5, 1.5, 2.5…)." }; }
    }
  }
  if (new Set(input.picks.map((p) => p.fixtureId)).size !== input.picks.length) {
    return { ok: false, error: "Mechi moja imewekwa mara mbili." };
  }
  if (input.date < tzDate()) return { ok: false, error: "Huwezi kuweka mkeka wa siku iliyopita." };

  const store = getStore();
  if (await store.getSlip(input.date, input.tier)) return { ok: false, error: "Mkeka wa siku hii tayari upo." };
  const slip = await store.createSlip(input, admin.id);
  await store.audit({ actorId: admin.id, action: "slip.published", entity: "slip", entityId: slip.id, after: input });
  revalidatePath("/");
  return { ok: true };
}

export async function confirmPayment(paymentId: string): Promise<PublishResult> {
  const admin = await requireAdmin();
  const store = getStore();
  const pay = (await store.listPayments("pending")).find((p) => p.id === paymentId);
  if (!pay) return { ok: false, error: "Malipo haya yameshashughulikiwa." };
  const sub = await store.confirmPayment(paymentId, admin.id, PLANS[pay.plan].days);
  await store.audit({ actorId: admin.id, action: "payment.confirmed", entity: "payment", entityId: paymentId, after: { endsAt: sub.endsAt } });
  try {
    await sendSms(pay.userPhone, `PondiFaza: VIP yako imefunguliwa mpaka ${sub.endsAt.slice(0, 10)}. Karibu!`);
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

export async function resolvePick(pickId: string, state: "won" | "lost" | "void", reason: string): Promise<PublishResult> {
  const admin = await requireAdmin();
  if (reason.trim().length < 3) return { ok: false, error: "Andika sababu (itaonekana kwenye rekodi)." };
  const store = getStore();
  const flagged = (await store.listFlaggedPicks()).find((p) => p.id === pickId);
  if (!flagged) return { ok: false, error: "Pick hii imeshatatuliwa." };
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
  if (![1, 7, 30].includes(days)) return { ok: false, error: "Siku si sahihi." };
  const store = getStore();
  const sub = await store.grantVip(userId, admin.id, days);
  await store.audit({ actorId: admin.id, action: "vip.granted", entity: "user", entityId: userId, after: { days, endsAt: sub.endsAt } });
  return { ok: true };
}
