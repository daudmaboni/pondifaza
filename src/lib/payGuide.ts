import type { PayMethod } from "./types";

/** The four mobile money networks a customer can pay FROM, with their USSD menu codes. */
export const CUSTOMER_NETWORKS = ["mpesa", "mixx", "airtel", "halopesa"] as const;
export type CustomerNetwork = (typeof CUSTOMER_NETWORKS)[number];

export const USSD: Record<CustomerNetwork, string> = {
  mpesa: "*150*00#",
  mixx: "*150*01#",
  airtel: "*150*60#",
  halopesa: "*150*88#",
};

/** Brand colour for each card's badge. */
export const NETWORK_COLORS: Record<CustomerNetwork, { bg: string; fg: string }> = {
  mpesa: { bg: "#E60000", fg: "#fff" },
  mixx: { bg: "#FFD100", fg: "#00205B" },
  airtel: { bg: "#ED1C24", fg: "#fff" },
  halopesa: { bg: "#F58220", fg: "#fff" },
};

export const isCustomerNetwork = (v: unknown): v is CustomerNetwork =>
  CUSTOMER_NETWORKS.includes(v as CustomerNetwork);

/**
 * Which of our numbers a customer on `net` should pay to:
 * our number on the same network first (cheapest), then our Lipa Namba,
 * then any other number (sent across networks).
 */
export function targetFor(net: CustomerNetwork, methods: PayMethod[]): { method: PayMethod; kind: "same" | "lipa" | "other" } | null {
  const same = methods.find((m) => m.network === net);
  if (same) return { method: same, kind: "same" };
  const lipa = methods.find((m) => m.network === "lipa");
  if (lipa) return { method: lipa, kind: "lipa" };
  const other = methods[0];
  return other ? { method: other, kind: "other" } : null;
}

