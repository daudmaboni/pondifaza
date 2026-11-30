"use client";

import { useEffect, useState } from "react";
import { CloseIcon } from "./icons";
import { useT } from "./LangProvider";

/**
 * Bottom sheet (Glide rules 7 + 8): rises from the bottom, dims the page,
 * and leaves the same way. Ways out: the × button, tapping outside, Esc.
 */
export function Sheet({
  open, onClose, title, children,
}: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const t = useT();
  // Stay mounted while open, and for the exit animation after closing.
  // (No setState during render: that update could get dropped, which closed
  // the sheet a few ms after it opened, so logout's confirm never showed.)
  const [lingering, setLingering] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      const raf = requestAnimationFrame(() => { setLingering(true); setShown(true); });
      return () => cancelAnimationFrame(raf);
    }
    const raf = requestAnimationFrame(() => setShown(false));
    const timer = setTimeout(() => setLingering(false), 250);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open && !lingering) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <button
        aria-label={t.common.close}
        onClick={onClose}
        className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${shown ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`absolute inset-x-0 bottom-0 mx-auto max-w-md rounded-t-3xl bg-card p-5 pb-[max(env(safe-area-inset-bottom),20px)] transition-transform duration-250 ease-out ${
          shown ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium">{title}</h2>
          <button onClick={onClose} aria-label={t.common.close} className="press flex size-11 items-center justify-center rounded-xl bg-ground">
            <CloseIcon size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
