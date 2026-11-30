// Central place for business settings and environment flags.
// Prices live here (not in the UI) so a price test is a one-line change.

export const TIMEZONE = "Africa/Dar_es_Salaam";

export type PlanId = "wiki" | "mwezi";

export const PLANS: Record<
  PlanId,
  { id: PlanId; name: string; days: number; priceTzs: number; note: string }
> = {
  wiki: { id: "wiki", name: "Wiki 1", days: 7, priceTzs: 10_000, note: "Siku 7 za VIP" },
  mwezi: {
    id: "mwezi",
    name: "Mwezi 1",
    days: 30,
    priceTzs: 35_000,
    note: "Siku 30 za VIP",
  },
};

export function isPlanId(v: unknown): v is PlanId {
  return v === "wiki" || v === "mwezi";
}

/** Brand names for the mobile money networks (same in both languages). */
export const NETWORK_LABELS = {
  mpesa: "M-Pesa",
  mixx: "Mixx by Yas",
  airtel: "Airtel Money",
  halopesa: "HaloPesa",
  lipa: "Lipa Namba",
} as const;

/** Lipa Namba shown on the payment screen. Set in .env once the merchant till exists. */
export const LIPA_NAMBA = process.env.NEXT_PUBLIC_LIPA_NAMBA || "[LIPA NAMBA]";
export const BUSINESS_NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME || "PONDI TECHNOLOGIES";
export const SUPPORT_WHATSAPP = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "";

/**
 * Demo mode = no Supabase keys. The app then runs on an in-memory store with
 * sample data, so the whole product can be clicked through before any account
 * is set up. Everything resets when the server restarts.
 */
export const DEMO_MODE = !(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

/** Demo mode only: the sample admin (0700 000 000) logs in at /ingia/admin with this. */
export const DEMO_ADMIN_PASSWORD = "demo-admin-2026";

/** Phones (E.164, comma separated) that become admins when they register. */
export const ADMIN_PHONES = (process.env.ADMIN_PHONES || (DEMO_MODE ? "+255700000000" : ""))
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const SESSION_DAYS = 90;
export const OTP_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCK_MINUTES = 15;
