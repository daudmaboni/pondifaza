"use client";

import { useState } from "react";
import { useT } from "./LangProvider";

/**
 * Feedback where you tapped (Glide rule 4): the button itself becomes
 * "Imenakiliwa ✓" in green for 2 s, or "Imeshindikana" in red.
 */
export function CopyButton({
  text, label, className = "",
}: { text: string; label?: string; className?: string }) {
  const t = useT();
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("fail");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  const look =
    state === "ok" ? "bg-won text-white" : state === "fail" ? "bg-danger text-white" : "bg-accent text-ink";
  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`press h-[46px] rounded-xl px-4 text-sm font-extrabold ${look} ${className}`}
    >
      {state === "ok" ? t.slip.copied : state === "fail" ? t.slip.copyFailed : (label ?? t.slip.copy)}
    </button>
  );
}
