"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { PLANS, isPlanId } from "@/lib/config";
import { getT } from "@/lib/lang";

export type PayState = { errors?: { reference?: string; form?: string } };

/**
 * The customer pays to the Lipa Namba on their phone, then types the
 * transaction ID from the confirmation SMS. An admin matches the ID against
 * the merchant statement and activates VIP. Each ID can only be used once.
 */
export async function submitPayment(_: PayState, fd: FormData): Promise<PayState> {
  const user = await requireUser("/vip");
  const t = await getT();
  const plan = fd.get("plan");
  if (!isPlanId(plan)) return { errors: { form: t.errors.choosePass } };

  const reference = String(fd.get("reference") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (reference.length < 6 || reference.length > 20) {
    return { errors: { reference: t.errors.refLength } };
  }

  const store = getStore();
  try {
    const p = await store.createPayment({ userId: user.id, plan, amountTzs: PLANS[plan].priceTzs, reference });
    await store.audit({ actorId: user.id, action: "payment.submitted", entity: "payment", entityId: p.id, after: { plan, reference } });
  } catch (e) {
    if (e instanceof Error && e.message === "DUPLICATE_REFERENCE") {
      const existing = await store.getPaymentByReference(reference);
      if (existing?.userId === user.id) redirect("/lipa/hali");
      return { errors: { reference: t.errors.refUsed } };
    }
    throw e;
  }
  redirect("/lipa/hali");
}
