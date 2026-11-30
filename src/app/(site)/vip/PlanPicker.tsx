"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PlanId } from "@/lib/config";
import { useT } from "@/components/LangProvider";

type Plan = { id: PlanId; name: string; note: string; priceTzs: number; saving?: string; perDay: string };

/** Remembers the last pass chosen on this phone (Glide rule 5). */
export function PlanPicker({ plans }: { plans: Plan[] }) {
  const t = useT();
  const [plan, setPlan] = useState<PlanId>("mwezi");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pf_plan");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read device memory once after mount
      if (saved === "wiki" || saved === "mwezi") setPlan(saved);
    } catch {}
  }, []);

  function choose(id: PlanId) {
    setPlan(id);
    try { localStorage.setItem("pf_plan", id); } catch {}
  }

  const current = plans.find((p) => p.id === plan)!;
  return (
    <>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 px-0.5 font-display text-xl font-extrabold">{t.vip.choosePass}</legend>
        {plans.map((p) => {
          const on = p.id === plan;
          return (
            <label
              key={p.id}
              className={`press flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-card p-3.5 ${
                on ? "border-pitch shadow-[0_0_0_3px_#CDE7D7]" : "border-card"
              }`}
            >
              <input type="radio" name="plan" value={p.id} checked={on} onChange={() => choose(p.id)} className="sr-only" />
              <span aria-hidden className={`size-[22px] flex-none rounded-full border-2 ${on ? "border-[7px] border-pitch" : "border-[#9AA6A0]"}`} />
              <span className="flex-1">
                <span className="flex items-center gap-2">
                  <span className="font-display text-2xl font-extrabold">{p.name}</span>
                  {p.saving && <span className="rounded-md bg-won px-1.5 py-0.5 text-[10px] font-extrabold text-white">{p.saving}</span>}
                </span>
                <span className="block text-xs text-muted">{p.note} · {p.perDay}</span>
              </span>
              <span className="font-display text-[26px] font-extrabold">TSh {p.priceTzs.toLocaleString("en-US")}</span>
            </label>
          );
        })}
      </fieldset>
      <Link
        href={`/lipa?plan=${plan}`}
        className="press sticky bottom-24 lg:bottom-6 flex h-[54px] items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-vip shadow-[0_2px_0_var(--color-accent-deep)]"
      >
        {t.vip.continue(`TSh ${current.priceTzs.toLocaleString("en-US")}`)}
      </Link>
    </>
  );
}
