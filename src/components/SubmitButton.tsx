"use client";

import { useFormStatus } from "react-dom";
import { useT } from "./LangProvider";

/**
 * Never wait in silence (Glide): the button answers at once, shows the wait
 * ("Inatuma…"), and stays disabled until the form is valid.
 */
export function SubmitButton({
  children, pendingLabel, disabled = false, variant = "accent", className = "",
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  disabled?: boolean;
  variant?: "accent" | "pitch" | "danger" | "ghost";
  className?: string;
}) {
  const { pending } = useFormStatus();
  const t = useT();
  const look = {
    accent: "bg-accent text-ink shadow-[0_2px_0_var(--color-accent-deep)]",
    pitch: "bg-pitch text-white",
    danger: "border-2 border-danger text-danger bg-white",
    ghost: "bg-transparent text-ink-2",
  }[variant];
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      className={`press h-[54px] w-full rounded-2xl text-base font-extrabold ${look} ${className}`}
    >
      {pending ? (pendingLabel ?? t.common.sending) : children}
    </button>
  );
}
