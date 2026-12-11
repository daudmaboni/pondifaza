import type {
  AuditEntry, Otp, PayMethod, Payment, PaymentStatus, Pick, PickState, Selection, Slip, Subscription, Tier, User,
} from "../types";

export type NewPick = {
  fixtureId: number;
  league: string;
  home: string;
  away: string;
  kickoffAt: string;
  selection: Selection;
  odds: number;
};

export type FlaggedPick = Pick & { slipDate: string; tier: Tier };

export type DashboardStats = {
  revenueToday: number;
  revenueMonth: number;
  activeVip: number;
  newUsers7d: number;
  pendingPayments: number;
  flaggedPicks: number;
};

/**
 * Everything the app needs from storage. There are two implementations:
 * Supabase (production) and an in-memory store with sample data (demo mode).
 * Pages never import either directly, only `getStore()`.
 */
export interface Store {
  // Slips
  /** All slips of one tier for a day, oldest posted first (the admin may post several). */
  getSlips(date: string, tier: Tier): Promise<Slip[]>;
  listSlips(opts: { tier?: Tier; from: string; to: string }): Promise<Slip[]>;
  createSlip(input: { date: string; tier: Tier; picks: NewPick[] }, actorId: string): Promise<Slip>;

  // Results engine
  listPendingPicks(startedBefore: string): Promise<Pick[]>;
  setPickResult(pickId: string, r: { state: PickState; homeGoals: number | null; awayGoals: number | null }): Promise<void>;
  flagPick(pickId: string, reason: string): Promise<void>;
  recomputeSlip(slipId: string): Promise<void>;
  listFlaggedPicks(): Promise<FlaggedPick[]>;

  // Users
  getUserById(id: string): Promise<User | null>;
  getUserByPhone(phone: string): Promise<User | null>;
  createUser(input: { name: string; phone: string; isAdmin: boolean }): Promise<User>;
  updateUser(id: string, patch: Partial<Pick_<User, "name" | "pinHash" | "failedPins" | "lockedUntil" | "isAdmin">>): Promise<void>;
  searchUsers(q: string): Promise<(User & { vipEndsAt: string | null })[]>;

  // OTP
  saveOtp(otp: Otp): Promise<void>;
  getOtp(phone: string): Promise<Otp | null>;
  bumpOtpAttempts(phone: string): Promise<void>;
  deleteOtp(phone: string): Promise<void>;

  // Subscriptions & payments
  vipEndsAt(userId: string): Promise<string | null>;
  /** Phone numbers of everyone with VIP active right now (for VIP SMS alerts). */
  activeVipPhones(): Promise<string[]>;
  createPayment(input: Pick_<Payment, "userId" | "plan" | "amountTzs" | "reference" | "network" | "payerPhone">): Promise<Payment>;
  getPaymentByReference(reference: string): Promise<Payment | null>;
  listPayments(status?: PaymentStatus): Promise<(Payment & { userName: string; userPhone: string })[]>;
  latestPayment(userId: string): Promise<Payment | null>;
  confirmPayment(paymentId: string, adminId: string, days: number): Promise<Subscription>;
  rejectPayment(paymentId: string, adminId: string, note: string): Promise<void>;
  grantVip(userId: string, adminId: string, days: number): Promise<Subscription>;

  // Numbers customers pay to (manual payments)
  listPayMethods(onlyEnabled?: boolean): Promise<PayMethod[]>;
  savePayMethod(input: Omit<PayMethod, "id" | "sort"> & { id?: string }): Promise<PayMethod>;
  deletePayMethod(id: string): Promise<void>;

  audit(entry: AuditEntry): Promise<void>;
  stats(today: string): Promise<DashboardStats>;
}

// `Pick` is our domain type, so alias TypeScript's built-in utility.
type Pick_<T, K extends keyof T> = { [P in K]: T[P] };
