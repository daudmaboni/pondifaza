"use client";

import { useState } from "react";
import { logout } from "@/app/actions/auth";
import { Sheet } from "@/components/Sheet";
import { SubmitButton } from "@/components/SubmitButton";
import { useT } from "@/components/LangProvider";

/** Log out: where people look, named plainly, one tap and one confirm (Glide rule 10). */
export function LogoutButton() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="press h-[52px] w-full rounded-2xl border-2 border-danger bg-card font-semibold text-danger">
        {t.logout.button}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.logout.title}>
        <p className="mb-4 text-sm text-ink-2">{t.logout.body}</p>
        <form action={logout} className="flex flex-col gap-2">
          <SubmitButton variant="danger" pendingLabel={t.logout.pending}>{t.logout.confirm}</SubmitButton>
          <button type="button" onClick={() => setOpen(false)} className="press h-[50px] rounded-2xl bg-ground font-semibold">
            {t.logout.stay}
          </button>
        </form>
      </Sheet>
    </>
  );
}
