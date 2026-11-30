"use client";

import { useState, useTransition } from "react";
import { grantVip } from "@/app/actions/admin";

/** Give VIP days by hand (compensation, testers). Logged in the audit trail. */
export function GrantButtons({ userId }: { userId: string }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<number | null>(null);
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-muted">Ongeza VIP:</span>
      {[1, 7, 30].map((d) => (
        <button key={d} disabled={pending} onClick={() => start(async () => { const r = await grantVip(userId, d); if (r.ok) setDone(d); })}
          className={`press h-10 rounded-full px-4 text-sm font-semibold tabular-nums ${done === d ? "bg-won text-white" : "bg-ground text-ink"}`}>
          {done === d ? `+${d} ✓` : `+${d}`}
        </button>
      ))}
    </div>
  );
}
