"use client";

import { useState } from "react";
import { logout } from "@/app/actions/auth";
import { Sheet } from "@/components/Sheet";
import { SubmitButton } from "@/components/SubmitButton";

/** Log out: where people look, named plainly, one tap and one confirm (Glide rule 10). */
export function LogoutButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="press h-[52px] w-full rounded-2xl border-2 border-danger bg-card font-bold text-danger">
        Toka kwenye akaunti
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Toka kwenye akaunti?">
        <p className="mb-4 text-sm text-ink-2">Utahitaji namba na PIN yako kuingia tena kwenye simu hii.</p>
        <form action={logout} className="flex flex-col gap-2">
          <SubmitButton variant="danger" pendingLabel="Inatoka…">Toka</SubmitButton>
          <button type="button" onClick={() => setOpen(false)} className="press h-[50px] rounded-2xl bg-ground font-bold">
            Hapana, baki
          </button>
        </form>
      </Sheet>
    </>
  );
}
