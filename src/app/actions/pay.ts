"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { PLANS, isPlanId } from "@/lib/config";
import { getT } from "@/lib/lang";
import { normalizePhone } from "@/lib/format";
import { activePayMethods } from "@/lib/payMethods";
import { isCustomerNetwork } from "@/lib/payGuide";

export type PayState = { errors?: { method?: string; payer?: string; reference?: string; form?: string } };

/**
 * The customer sends money to one of our numbers (M-Pesa, Mixx, Airtel,
 * HaloPesa or a Lipa Namba), then types the number they paid from and the
 * transaction ID from the confirmation SMS. An admin matches it against the
 * statement and activates VIP. Each transaction ID can only be used once.
 */
export async function submitPayment(_: PayState, fd: FormData): Promise<PayState> {
  const user = await requireUser("/vip");
  const t = await getT();
  const plan = fd.get("plan");
  if (!isPlanId(plan)) return { errors: { form: t.errors.choosePass } };

  const methods = await activePayMethods();
  const method = methods.find((m) => m.id === fd.get("method"));
  const network = fd.get("network");
  if (!method || !isCustomerNetwork(network)) return { errors: { method: t.errors.chooseMethod } };

  const payerPhone = normalizePhone(String(fd.get("payer") ?? ""));
  if (!payerPhone) return { errors: { payer: t.errors.payerPhone } };

  const reference = String(fd.get("reference") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (reference.length < 6 || reference.length > 20) {
    return { errors: { reference: t.errors.refLength } };
  }

  const store = getStore();
  try {
    const p = await store.createPayment({
      userId: user.id, plan, amountTzs: PLANS[plan].priceTzs, reference, network, payerPhone,
    });
    await store.audit({
      actorId: user.id, action: "payment.submitted", entity: "payment", entityId: p.id,
      after: { plan, reference, network, paidTo: `${method.network} ${method.number}`, payerPhone },
    });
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
