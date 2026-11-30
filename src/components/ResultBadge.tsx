"use client";

import type { PickState } from "@/lib/types";
import { useT } from "./LangProvider";

// Won/lost use colour AND a word/symbol, so they don't rely on colour alone.
const LOOK: Record<PickState, string> = {
  won: "bg-won text-white",
  lost: "bg-lost text-white",
  void: "bg-void text-ink-2",
  pending: "bg-ground text-ink-2",
};

export function ResultBadge({ state, small = false }: { state: PickState; small?: boolean }) {
  const t = useT();
  const l = { text: t.result[state], cls: LOOK[state] };
  if (small) {
    const sym = state === "won" ? "✓" : state === "lost" ? "✕" : state === "void" ? "V" : "…";
    return (
      <span aria-label={l.text} className={`flex size-5 items-center justify-center rounded-full text-[10px] font-semibold ${l.cls}`}>
        {sym}
      </span>
    );
  }
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${l.cls}`}>{l.text}</span>;
}
