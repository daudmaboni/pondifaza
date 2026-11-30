import type { PickState } from "@/lib/types";

// Won/lost use colour AND a word/symbol, so they don't rely on colour alone.
const LOOK: Record<PickState, { text: string; cls: string }> = {
  won: { text: "✓ Imeshinda", cls: "bg-won text-white" },
  lost: { text: "✕ Imeliwa", cls: "bg-lost text-white" },
  void: { text: "Void", cls: "bg-void text-ink-2" },
  pending: { text: "Inasubiri", cls: "bg-ground text-ink-2" },
};

export function ResultBadge({ state, small = false }: { state: PickState; small?: boolean }) {
  const l = LOOK[state];
  if (small) {
    const sym = state === "won" ? "✓" : state === "lost" ? "✕" : state === "void" ? "V" : "…";
    return (
      <span aria-label={l.text} className={`flex size-5 items-center justify-center rounded-md text-[11px] font-extrabold ${l.cls}`}>
        {sym}
      </span>
    );
  }
  return <span className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${l.cls}`}>{l.text}</span>;
}
