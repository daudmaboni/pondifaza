import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Otp, PayMethod, Payment, Pick, Slip, Subscription, User } from "../types";
import { tzDate } from "../format";
import type { FlaggedPick, Store } from "./types";

/**
 * Production store. Uses the service-role key, so it must only ever run on the
 * server (this file is imported from server code only; the key has no
 * NEXT_PUBLIC_ prefix, so Next.js never ships it to the browser).
 */

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toPick = (r: any): Pick => ({
  id: r.id, slipId: r.slip_id, fixtureId: Number(r.fixture_id), league: r.league, home: r.home, away: r.away,
  kickoffAt: r.kickoff_at, selection: r.selection, odds: Number(r.odds), state: r.state,
  homeGoals: r.home_goals, awayGoals: r.away_goals, reviewReason: r.review_reason, settledAt: r.settled_at,
});
const toSlip = (r: any): Slip => ({
  id: r.id, date: r.slip_date, tier: r.tier, status: r.status, publishedAt: r.published_at,
  firstKickoffAt: r.first_kickoff_at,
  // Kickoff order (earliest first); posting order only breaks ties.
  picks: ((r.picks ?? []) as any[])
    .sort((a, b) => new Date(a.kickoff_at).getTime() - new Date(b.kickoff_at).getTime() || a.position - b.position)
    .map(toPick),
});
const toUser = (r: any): User => ({
  id: r.id, name: r.name, phone: r.phone, isAdmin: r.is_admin, pinHash: r.pin_hash, passwordHash: r.password_hash ?? null,
  failedPins: r.failed_pins, lockedUntil: r.locked_until, createdAt: r.created_at,
});
const toPayment = (r: any): Payment => ({
  id: r.id, userId: r.user_id, plan: r.plan, amountTzs: r.amount_tzs, reference: r.reference,
  network: r.network ?? null, payerPhone: r.payer_phone ?? null, status: r.status, note: r.note, createdAt: r.created_at, decidedAt: r.decided_at, decidedBy: r.decided_by,
});
const toMethod = (r: any): PayMethod => ({
  id: r.id, network: r.network, number: r.number, accountName: r.account_name, enabled: r.enabled, sort: r.sort,
});
const toSub = (r: any): Subscription => ({
  id: r.id, userId: r.user_id, startsAt: r.starts_at, endsAt: r.ends_at, paymentId: r.payment_id,
});

const SLIP_SELECT = "*, picks(*)";

export const supabaseStore: Store = {
  async getSlips(date, tier) {
    const data = must(await sb().from("slips").select(SLIP_SELECT).eq("slip_date", date).eq("tier", tier).order("published_at", { ascending: true }));
    return (data as any[]).map(toSlip);
  },
  async listSlips({ tier, from, to }) {
    let q = sb().from("slips").select(SLIP_SELECT).gte("slip_date", from).lte("slip_date", to).order("slip_date", { ascending: false }).order("published_at", { ascending: false });
    if (tier) q = q.eq("tier", tier);
    return (must(await q) as any[]).map(toSlip);
  },
  async createSlip({ date, tier, picks }, actorId) {
    const first = picks.map((p) => p.kickoffAt).sort()[0];
    const slip = must(await sb().from("slips").insert({
      slip_date: date, tier, first_kickoff_at: first, created_by: actorId,
    }).select().single()) as any;
    const ordered = [...picks].sort((a, b) => a.kickoffAt.localeCompare(b.kickoffAt));
    must(await sb().from("picks").insert(ordered.map((p, i) => ({
      slip_id: slip.id, fixture_id: p.fixtureId, league: p.league, home: p.home, away: p.away,
      kickoff_at: p.kickoffAt, selection: p.selection, odds: p.odds, position: i,
    }))));
    return toSlip(must(await sb().from("slips").select(SLIP_SELECT).eq("id", slip.id).single()));
  },

  async listPendingPicks(startedBefore) {
    return (must(await sb().from("picks").select("*").eq("state", "pending").lt("kickoff_at", startedBefore)) as any[]).map(toPick);
  },
  async setPickResult(pickId, r) {
    // `.eq("state","pending")` makes this idempotent: a second run changes nothing.
    must(await sb().from("picks").update({
      state: r.state, home_goals: r.homeGoals, away_goals: r.awayGoals, review_reason: null,
      settled_at: new Date().toISOString(),
    }).eq("id", pickId).eq("state", "pending"));
  },
  async flagPick(pickId, reason) {
    must(await sb().from("picks").update({ review_reason: reason }).eq("id", pickId));
  },
  async recomputeSlip(slipId) {
    must(await sb().rpc("recompute_slip", { p_slip: slipId }));
  },
  async listFlaggedPicks() {
    const rows = must(await sb().from("picks").select("*, slips(slip_date, tier)").eq("state", "pending").not("review_reason", "is", null)) as any[];
    return rows.map((r): FlaggedPick => ({ ...toPick(r), slipDate: r.slips.slip_date, tier: r.slips.tier }));
  },

  async getUserById(id) {
    const d = must(await sb().from("users").select("*").eq("id", id).maybeSingle());
    return d ? toUser(d) : null;
  },
  async getUserByPhone(phone) {
    const d = must(await sb().from("users").select("*").eq("phone", phone).maybeSingle());
    return d ? toUser(d) : null;
  },
  async createUser({ name, phone, isAdmin }) {
    return toUser(must(await sb().from("users").insert({ name, phone, is_admin: isAdmin }).select().single()));
  },
  async updateUser(id, patch) {
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.pinHash !== undefined) row.pin_hash = patch.pinHash;
    if (patch.failedPins !== undefined) row.failed_pins = patch.failedPins;
    if (patch.lockedUntil !== undefined) row.locked_until = patch.lockedUntil;
    if (patch.isAdmin !== undefined) row.is_admin = patch.isAdmin;
    must(await sb().from("users").update(row).eq("id", id));
  },
  async searchUsers(q) {
    let query = sb().from("users").select("*, subscriptions(ends_at)").order("created_at", { ascending: false }).limit(50);
    const term = q.trim().replace(/[%,()]/g, "");
    if (term) query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%`);
    const now = new Date().toISOString();
    return (must(await query) as any[]).map((r) => ({
      ...toUser(r),
      vipEndsAt: ((r.subscriptions ?? []) as any[]).map((s) => s.ends_at).filter((e) => e > now).sort().pop() ?? null,
    }));
  },

  async saveOtp(o) {
    must(await sb().from("otp_codes").upsert({ phone: o.phone, code_hash: o.codeHash, expires_at: o.expiresAt, attempts: o.attempts, sent_at: o.sentAt }));
  },
  async getOtp(phone) {
    const d = must(await sb().from("otp_codes").select("*").eq("phone", phone).maybeSingle()) as any;
    return d ? ({ phone: d.phone, codeHash: d.code_hash, expiresAt: d.expires_at, attempts: d.attempts, sentAt: d.sent_at } as Otp) : null;
  },
  async bumpOtpAttempts(phone) {
    const o = await supabaseStore.getOtp(phone);
    if (o) must(await sb().from("otp_codes").update({ attempts: o.attempts + 1 }).eq("phone", phone));
  },
  async deleteOtp(phone) {
    must(await sb().from("otp_codes").delete().eq("phone", phone));
  },

  async vipEndsAt(userId) {
    const now = new Date().toISOString();
    const d = must(await sb().from("subscriptions").select("ends_at").eq("user_id", userId).lte("starts_at", now).gt("ends_at", now)
      .order("ends_at", { ascending: false }).limit(1)) as any[];
    return d[0]?.ends_at ?? null;
  },
  async activeVipPhones() {
    const now = new Date().toISOString();
    const subs = must(await sb().from("subscriptions").select("user_id").lte("starts_at", now).gt("ends_at", now)) as any[];
    const ids = [...new Set(subs.map((s) => s.user_id as string))];
    if (!ids.length) return [];
    const phones: string[] = [];
    for (let i = 0; i < ids.length; i += 200) {
      const rows = must(await sb().from("users").select("phone").in("id", ids.slice(i, i + 200))) as any[];
      phones.push(...rows.map((r) => r.phone as string));
    }
    return phones;
  },
  async createPayment(input) {
    const res = await sb().from("payments").insert({
      user_id: input.userId, plan: input.plan, amount_tzs: input.amountTzs, reference: input.reference,
      network: input.network, payer_phone: input.payerPhone,
    }).select().single();
    if (res.error?.code === "23505") throw new Error("DUPLICATE_REFERENCE");
    return toPayment(must(res));
  },
  async getPaymentByReference(reference) {
    const d = must(await sb().from("payments").select("*").eq("reference", reference).maybeSingle());
    return d ? toPayment(d) : null;
  },
  async listPayments(status) {
    let q = sb().from("payments").select("*, users!payments_user_id_fkey(name, phone)").order("created_at", { ascending: false }).limit(200);
    if (status) q = q.eq("status", status);
    return (must(await q) as any[]).map((r) => ({ ...toPayment(r), userName: r.users.name, userPhone: r.users.phone }));
  },
  async latestPayment(userId) {
    const d = must(await sb().from("payments").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(1)) as any[];
    return d[0] ? toPayment(d[0]) : null;
  },
  async confirmPayment(paymentId, adminId, days) {
    return toSub(must(await sb().rpc("confirm_payment", { p_payment: paymentId, p_admin: adminId, p_days: days })));
  },
  async rejectPayment(paymentId, adminId, note) {
    must(await sb().from("payments").update({ status: "rejected", note, decided_at: new Date().toISOString(), decided_by: adminId })
      .eq("id", paymentId).eq("status", "pending"));
  },
  async grantVip(userId, _adminId, days) {
    const end = await supabaseStore.vipEndsAt(userId);
    const start = end ? new Date(end) : new Date();
    return toSub(must(await sb().from("subscriptions").insert({
      user_id: userId, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + days * 86_400_000).toISOString(),
    }).select().single()));
  },

  async listPayMethods(onlyEnabled) {
    let q = sb().from("pay_methods").select("*").order("sort").order("created_at");
    if (onlyEnabled) q = q.eq("enabled", true);
    return (must(await q) as any[]).map(toMethod);
  },
  async savePayMethod(input) {
    const row = { network: input.network, number: input.number, account_name: input.accountName, enabled: input.enabled };
    const res = input.id
      ? await sb().from("pay_methods").update(row).eq("id", input.id).select().single()
      : await sb().from("pay_methods").insert(row).select().single();
    return toMethod(must(res));
  },
  async deletePayMethod(id) {
    must(await sb().from("pay_methods").delete().eq("id", id));
  },
  async audit(e) {
    must(await sb().from("audit_log").insert({
      actor_id: e.actorId, action: e.action, entity: e.entity, entity_id: e.entityId,
      before_data: e.before ?? null, after_data: e.after ?? null, reason: e.reason ?? null,
    }));
  },
  async stats(today) {
    const monthStart = `${today.slice(0, 7)}-01`;
    const paid = must(await sb().from("payments").select("amount_tzs, decided_at").eq("status", "paid").gte("decided_at", `${monthStart}T00:00:00+03:00`)) as any[];
    const now = new Date().toISOString();
    const subs = must(await sb().from("subscriptions").select("user_id").lte("starts_at", now).gt("ends_at", now)) as any[];
    const week = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const newUsers = await sb().from("users").select("id", { count: "exact", head: true }).gte("created_at", week);
    const pending = await sb().from("payments").select("id", { count: "exact", head: true }).eq("status", "pending");
    const flagged = await sb().from("picks").select("id", { count: "exact", head: true }).eq("state", "pending").not("review_reason", "is", null);
    return {
      revenueMonth: paid.reduce((a, p) => a + p.amount_tzs, 0),
      revenueToday: paid.filter((p) => tzDate(0, new Date(p.decided_at)) === today).reduce((a, p) => a + p.amount_tzs, 0),
      activeVip: new Set(subs.map((s) => s.user_id)).size,
      newUsers7d: newUsers.count ?? 0,
      pendingPayments: pending.count ?? 0,
      flaggedPicks: flagged.count ?? 0,
    };
  },
};
