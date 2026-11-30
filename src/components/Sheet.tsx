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
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  // Mount immediately when opened (adjusting state during render, not in an effect).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setMounted(true);
  }

  useEffect(() => {
    // Next frame: slide in / out. After the exit animation: unmount.
    const raf = requestAnimationFrame(() => setShown(open));
    const t = open ? null : setTimeout(() => setMounted(false), 250);
    return () => { cancelAnimationFrame(raf); if (t) clearTimeout(t); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;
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
          <h2 className="font-display text-2xl font-extrabold">{title}</h2>
          <button onClick={onClose} aria-label={t.common.close} className="press flex size-11 items-center justify-center rounded-xl bg-ground">
            <CloseIcon size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
