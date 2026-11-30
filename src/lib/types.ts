export type Tier = "free" | "vip";
export type PickState = "pending" | "won" | "lost" | "void";
export type SlipStatus = "pending" | "won" | "lost" | "void";

/** Markets are a fixed list so the results engine knows the rule for each one. */
export type Market = "1x2" | "dc" | "ou" | "btts" | "dnb" | "team_ou";

export type Selection =
  | { market: "1x2"; outcome: "home" | "draw" | "away" }
  | { market: "dc"; outcome: "1X" | "X2" | "12" }
  | { market: "ou"; side: "over" | "under"; line: number }
  | { market: "btts"; outcome: "yes" | "no" }
  | { market: "dnb"; outcome: "home" | "away" }
  | { market: "team_ou"; team: "home" | "away"; side: "over" | "under"; line: number };

export type Pick = {
  id: string;
  slipId: string;
  fixtureId: number;
  league: string;
  home: string;
  away: string;
  kickoffAt: string; // ISO
  selection: Selection;
  odds: number;
  state: PickState;
  homeGoals: number | null;
  awayGoals: number | null;
  /** Set when the engine could not settle on its own (postponed, abandoned…). */
  reviewReason: string | null;
  settledAt: string | null;
};

export type Slip = {
  id: string;
  date: string; // YYYY-MM-DD in Tanzania time
  tier: Tier;
  status: SlipStatus;
  publishedAt: string;
  firstKickoffAt: string;
  picks: Pick[];
};

export type User = {
  id: string;
  name: string;
  phone: string; // E.164, e.g. +255712345678
  isAdmin: boolean;
  pinHash: string | null;
  /** Admins only: bcrypt hash of a full password. When set, PIN login is refused. */
  passwordHash: string | null;
  failedPins: number;
  lockedUntil: string | null;
  createdAt: string;
};

export type Subscription = {
  id: string;
  userId: string;
  startsAt: string;
  endsAt: string;
  paymentId: string | null;
};

export type PaymentStatus = "pending" | "paid" | "rejected";

export const PAY_NETWORKS = ["mpesa", "mixx", "airtel", "halopesa", "lipa"] as const;
export type PayNetwork = (typeof PAY_NETWORKS)[number];
export const isPayNetwork = (v: unknown): v is PayNetwork => PAY_NETWORKS.includes(v as PayNetwork);

/** A number customers send money to (managed in Admin → Malipo). */
export type PayMethod = {
  id: string;
  network: PayNetwork;
  number: string;
  accountName: string;
  enabled: boolean;
  sort: number;
};

export type Payment = {
  id: string;
  userId: string;
  plan: "wiki" | "mwezi";
  amountTzs: number;
  reference: string; // mobile-money transaction ID typed by the customer
  network: PayNetwork | null; // network the customer says they paid with
  payerPhone: string | null; // number they paid from
  status: PaymentStatus;
  note: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
};

export type Otp = {
  phone: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
  sentAt: string;
};

export type AuditEntry = {
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
};

export type Fixture = {
  id: number;
  league: string;
  country: string;
  home: string;
  away: string;
  kickoffAt: string;
  status: string; // API-Football short status: NS, 1H, FT, PST…
  homeGoals: number | null; // 90-minute score
  awayGoals: number | null;
};

/** Live state of one fixture, for the score shown on an open slip. */
export type LiveScore = {
  id: number;
  status: string; // NS, 1H, HT, 2H, ET, P, FT, AET, PEN, PST…
  elapsed: number | null; // match minute
  home: number | null; // current score (90-minute score once FT)
  away: number | null;
};
