import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { DEMO_ADMIN_PASSWORD } from "../config";
import type { Otp, PayMethod, Payment, Pick, Selection, Slip, Subscription, Tier, User } from "../types";
import { addDays, tzDate } from "../format";
import { settleSelection, slipStatus } from "../settle";
import type { DashboardStats, FlaggedPick, NewPick, Store } from "./types";

/**
 * In-memory store used in demo mode (no Supabase keys). It is seeded with 30
 * days of sample slips so every screen has something real-looking to show.
 * Data lives on globalThis so it survives hot reloads in `next dev`.
 */

type DB = {
  users: User[];
  otps: Map<string, Otp>;
  slips: Slip[];
  subs: Subscription[];
  payments: Payment[];
  methods: PayMethod[];
};

const g = globalThis as unknown as { __pfdb?: DB };

const MATCHES: [string, string, string][] = [
  ["England · Premier League", "Arsenal", "Brentford"],
  ["Italy · Serie A", "Inter", "Como"],
  ["Germany · Bundesliga", "Bayern München", "Mainz 05"],
  ["Spain · La Liga", "Real Madrid", "Getafe"],
  ["England · Premier League", "Manchester City", "Fulham"],
  ["France · Ligue 1", "Paris Saint Germain", "Nantes"],
  ["Tanzania · NBC Premier League", "Simba SC", "KMC"],
  ["Tanzania · NBC Premier League", "Young Africans", "Coastal Union"],
  ["Netherlands · Eredivisie", "PSV", "Heracles"],
  ["Spain · La Liga", "Barcelona", "Alavés"],
  ["Italy · Serie A", "Napoli", "Lecce"],
  ["Germany · Bundesliga", "Borussia Dortmund", "Wolfsburg"],
];

const SELECTIONS: { s: Selection; odds: number }[] = [
  { s: { market: "1x2", outcome: "home" }, odds: 1.45 },
  { s: { market: "ou", side: "over", line: 1.5 }, odds: 1.3 },
  { s: { market: "btts", outcome: "yes" }, odds: 1.7 },
  { s: { market: "dc", outcome: "1X" }, odds: 1.25 },
  { s: { market: "ou", side: "over", line: 2.5 }, odds: 1.85 },
];

// W = won, L = lost, V = void, oldest first (29 days ago … yesterday)
const FREE_PATTERN = "WWLWWVWWWLWWWWLWWVWWLWWWWLWVW";
const VIP_PATTERN = "WLWWVWLWWWLWWLWWWVWLWWLWWWLWL";

function kickoff(date: string, hour: number, minute = 0) {
  // Tanzania is UTC+3 all year.
  return new Date(`${date}T${String(hour - 3).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00Z`).toISOString();
}

function buildSlip(date: string, tier: Tier, dayIndex: number, outcome: "W" | "L" | "V" | null): Slip {
  const id = randomUUID();
  const legs = tier === "free" ? 3 : 5;
  const hours = [16, 17, 19, 21, 22];
  const picks: Pick[] = Array.from({ length: legs }, (_, i) => {
    const [league, home, away] = MATCHES[(dayIndex * 3 + i + (tier === "vip" ? 5 : 0)) % MATCHES.length];
    const sel = SELECTIONS[(dayIndex + i) % SELECTIONS.length];
    const pickOdds = tier === "vip" ? Math.round((sel.odds + 0.12) * 100) / 100 : sel.odds;
    // Scores that produce the wanted outcome for the whole slip.
    let homeGoals: number | null = null;
    let awayGoals: number | null = null;
    let state: Pick["state"] = "pending";
    if (outcome) {
      const wantWin = outcome === "W" || (outcome === "L" && i !== 1);
      const winning: [number, number][] = [[2, 1], [3, 1], [2, 2], [1, 0]];
      const losing: [number, number][] = [[0, 1], [0, 0], [1, 0], [1, 2]];
      const pool = wantWin ? winning : losing;
      for (const [h, a] of pool) {
        if (settleSelection(sel.s, h, a) === (wantWin ? "won" : "lost")) { homeGoals = h; awayGoals = a; break; }
      }
      state = outcome === "V" && i === 0 ? "void" : wantWin ? "won" : "lost";
      if (outcome === "V") state = "void";
    }
    return {
      id: randomUUID(), slipId: id, fixtureId: 100000 + dayIndex * 10 + i + (tier === "vip" ? 5 : 0),
      league, home, away, kickoffAt: kickoff(date, hours[i % hours.length], i * 5),
      selection: sel.s, odds: pickOdds, state, homeGoals, awayGoals,
      reviewReason: outcome === "V" ? "Mechi imeahirishwa" : null,
      settledAt: outcome ? kickoff(date, 23, 50) : null,
    };
  });
  return {
    id, date, tier, status: outcome ? slipStatus(picks) : "pending",
    publishedAt: kickoff(date, 9, 12), firstKickoffAt: picks[0].kickoffAt, picks,
  };
}

function seed(): DB {
  const today = tzDate();
  const slips: Slip[] = [];
  for (let back = 29; back >= 1; back--) {
    const date = addDays(today, -back);
    const idx = 29 - back;
    slips.push(buildSlip(date, "free", idx, FREE_PATTERN[idx] as "W" | "L" | "V"));
    slips.push(buildSlip(date, "vip", idx, VIP_PATTERN[idx] as "W" | "L" | "V"));
  }
  // Today: published this morning, matches later today, not settled yet.
  const t = buildSlip(today, "free", 30, null);
  const v = buildSlip(today, "vip", 30, null);
  for (const s of [t, v]) {
    // Keep today's kickoffs in the future so the demo shows a live, open slip.
    const base = Date.now() + 2 * 3_600_000;
    s.picks.forEach((p, i) => (p.kickoffAt = new Date(base + i * 75 * 60_000).toISOString()));
    s.firstKickoffAt = s.picks[0].kickoffAt;
    s.publishedAt = new Date(Date.now() - 3 * 3_600_000).toISOString();
  }
  slips.push(t, v);

  const admin: User = {
    id: randomUUID(), name: "Admin", phone: "+255700000000", isAdmin: true,
    pinHash: null, passwordHash: bcrypt.hashSync(DEMO_ADMIN_PASSWORD, 10), failedPins: 0, lockedUntil: null, createdAt: new Date().toISOString(),
  };
  return { users: [admin], otps: new Map(), slips, subs: [], payments: [],
    methods: [{ id: randomUUID(), network: "mpesa", number: "0754 000 000", accountName: "PONDI TECHNOLOGIES", enabled: true, sort: 0 }] };
}

function db(): DB {
  if (!g.__pfdb) g.__pfdb = seed();
  return g.__pfdb;
}

const clone = <T,>(v: T): T => structuredClone(v);

export const mockStore: Store = {
  async getSlips(date, tier) {
    return clone(db().slips.filter((x) => x.date === date && x.tier === tier));
  },
  async listSlips({ tier, from, to }) {
    return clone(
      db().slips
        .filter((s) => (!tier || s.tier === tier) && s.date >= from && s.date <= to)
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    );
  },
  async createSlip({ date, tier, picks }) {
    const id = randomUUID();
    const full: Pick[] = [...picks].sort((a, b) => a.kickoffAt.localeCompare(b.kickoffAt)).map((p: NewPick) => ({
      ...p, id: randomUUID(), slipId: id, state: "pending", homeGoals: null, awayGoals: null,
      reviewReason: null, settledAt: null,
    }));
    const first = full.map((p) => p.kickoffAt).sort()[0];
    const slip: Slip = { id, date, tier, status: "pending", publishedAt: new Date().toISOString(), firstKickoffAt: first, picks: full };
    db().slips.push(slip);
    return clone(slip);
  },

  async listPendingPicks(startedBefore) {
    return clone(db().slips.flatMap((s) => s.picks).filter((p) => p.state === "pending" && p.kickoffAt < startedBefore));
  },
  async setPickResult(pickId, r) {
    const p = db().slips.flatMap((s) => s.picks).find((x) => x.id === pickId);
    if (!p || p.state !== "pending") return;
    Object.assign(p, r, { reviewReason: null, settledAt: new Date().toISOString() });
  },
  async flagPick(pickId, reason) {
    const p = db().slips.flatMap((s) => s.picks).find((x) => x.id === pickId);
    if (p) p.reviewReason = reason;
  },
  async recomputeSlip(slipId) {
    const s = db().slips.find((x) => x.id === slipId);
    if (s) s.status = slipStatus(s.picks);
  },
  async listFlaggedPicks() {
    const out: FlaggedPick[] = [];
    for (const s of db().slips) for (const p of s.picks)
      if (p.state === "pending" && p.reviewReason) out.push({ ...clone(p), slipDate: s.date, tier: s.tier });
    return out;
  },

  async getUserById(id) { const u = db().users.find((x) => x.id === id); return u ? clone(u) : null; },
  async getUserByPhone(phone) { const u = db().users.find((x) => x.phone === phone); return u ? clone(u) : null; },
  async createUser({ name, phone, isAdmin }) {
    const u: User = { id: randomUUID(), name, phone, isAdmin, pinHash: null, passwordHash: null, failedPins: 0, lockedUntil: null, createdAt: new Date().toISOString() };
    db().users.push(u);
    return clone(u);
  },
  async updateUser(id, patch) { const u = db().users.find((x) => x.id === id); if (u) Object.assign(u, patch); },
  async searchUsers(q) {
    const term = q.trim().toLowerCase();
    const now = new Date().toISOString();
    return db().users
      .filter((u) => !term || u.name.toLowerCase().includes(term) || u.phone.includes(term))
      .slice(0, 50)
      .map((u) => {
        const end = db().subs.filter((s) => s.userId === u.id && s.endsAt > now).map((s) => s.endsAt).sort().pop() ?? null;
        return { ...clone(u), vipEndsAt: end };
      });
  },

  async saveOtp(otp) { db().otps.set(otp.phone, { ...otp }); },
  async getOtp(phone) { const o = db().otps.get(phone); return o ? { ...o } : null; },
  async bumpOtpAttempts(phone) { const o = db().otps.get(phone); if (o) o.attempts++; },
  async deleteOtp(phone) { db().otps.delete(phone); },

  async vipEndsAt(userId) {
    const now = new Date().toISOString();
    return db().subs.filter((s) => s.userId === userId && s.startsAt <= now && s.endsAt > now)
      .map((s) => s.endsAt).sort().pop() ?? null;
  },
  async activeVipPhones() {
    const now = new Date().toISOString();
    const ids = new Set(db().subs.filter((s) => s.startsAt <= now && s.endsAt > now).map((s) => s.userId));
    return db().users.filter((u) => ids.has(u.id)).map((u) => u.phone);
  },
  async createPayment(input) {
    if (db().payments.some((p) => p.reference === input.reference)) throw new Error("DUPLICATE_REFERENCE");
    const p: Payment = { ...input, id: randomUUID(), status: "pending", note: null, createdAt: new Date().toISOString(), decidedAt: null, decidedBy: null };
    db().payments.push(p);
    return clone(p);
  },
  async getPaymentByReference(reference) { const p = db().payments.find((x) => x.reference === reference); return p ? clone(p) : null; },
  async listPayments(status) {
    return db().payments.filter((p) => !status || p.status === status)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .map((p) => { const u = db().users.find((x) => x.id === p.userId)!; return { ...clone(p), userName: u.name, userPhone: u.phone }; });
  },
  async latestPayment(userId) {
    const p = db().payments.filter((x) => x.userId === userId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
    return p ? clone(p) : null;
  },
  async confirmPayment(paymentId, adminId, days) {
    const p = db().payments.find((x) => x.id === paymentId);
    if (!p) throw new Error("Payment not found");
    if (p.status !== "pending") throw new Error(`Payment already ${p.status}`);
    p.status = "paid"; p.decidedAt = new Date().toISOString(); p.decidedBy = adminId;
    return addSub(p.userId, days, p.id);
  },
  async rejectPayment(paymentId, adminId, note) {
    const p = db().payments.find((x) => x.id === paymentId);
    if (!p || p.status !== "pending") return;
    p.status = "rejected"; p.note = note; p.decidedAt = new Date().toISOString(); p.decidedBy = adminId;
  },
  async grantVip(userId, _adminId, days) { return addSub(userId, days, null); },

  async listPayMethods(onlyEnabled) {
    return db().methods.filter((m) => !onlyEnabled || m.enabled).map(clone);
  },
  async savePayMethod(input) {
    const list = db().methods;
    const existing = input.id ? list.find((m) => m.id === input.id) : undefined;
    if (existing) { Object.assign(existing, { network: input.network, number: input.number, accountName: input.accountName, enabled: input.enabled }); return clone(existing); }
    const m: PayMethod = { id: randomUUID(), network: input.network, number: input.number, accountName: input.accountName, enabled: input.enabled, sort: list.length };
    list.push(m);
    return clone(m);
  },
  async deletePayMethod(id) { db().methods = db().methods.filter((m) => m.id !== id); },

  async audit(entry) {
    if (process.env.NODE_ENV !== "test") console.info("[audit]", entry.action, entry.entity, entry.entityId);
  },
  async stats(today) {
    const paid = db().payments.filter((p) => p.status === "paid" && p.decidedAt);
    const month = today.slice(0, 7);
    const now = new Date().toISOString();
    const s: DashboardStats = {
      revenueToday: paid.filter((p) => tzDate(0, new Date(p.decidedAt!)) === today).reduce((a, p) => a + p.amountTzs, 0),
      revenueMonth: paid.filter((p) => tzDate(0, new Date(p.decidedAt!)).startsWith(month)).reduce((a, p) => a + p.amountTzs, 0),
      activeVip: new Set(db().subs.filter((x) => x.endsAt > now && x.startsAt <= now).map((x) => x.userId)).size,
      newUsers7d: db().users.filter((u) => u.createdAt > new Date(Date.now() - 7 * 86_400_000).toISOString()).length,
      pendingPayments: db().payments.filter((p) => p.status === "pending").length,
      flaggedPicks: (await mockStore.listFlaggedPicks()).length,
    };
    return s;
  },
};

function addSub(userId: string, days: number, paymentId: string | null): Subscription {
  const now = new Date();
  const latest = db().subs.filter((s) => s.userId === userId).map((s) => s.endsAt).sort().pop();
  const start = latest && latest > now.toISOString() ? new Date(latest) : now;
  const sub: Subscription = {
    id: randomUUID(), userId, paymentId,
    startsAt: start.toISOString(), endsAt: new Date(start.getTime() + days * 86_400_000).toISOString(),
  };
  db().subs.push(sub);
  return clone(sub);
}
