import { getStore } from "./store";
import { BUSINESS_NAME } from "./config";
import type { PayMethod } from "./types";

/**
 * Numbers shown on the payment page. They are managed in Admin → Malipo.
 * Until the admin adds one, a Lipa Namba set in the environment still works.
 */
export async function activePayMethods(): Promise<PayMethod[]> {
  const list = await getStore().listPayMethods(true);
  if (list.length) return list;
  const env = process.env.NEXT_PUBLIC_LIPA_NAMBA;
  return env ? [{ id: "env", network: "lipa", number: env, accountName: BUSINESS_NAME, enabled: true, sort: 0 }] : [];
}
