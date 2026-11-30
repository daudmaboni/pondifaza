/** PondiFaza wordmark: a small gradient mark, "Pondi" in ink, "Faza" in green. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display font-semibold tracking-[-0.03em] text-ink ${className}`}>
      <span aria-hidden className="relative flex size-[1.05em] flex-none items-center justify-center rounded-full bg-[conic-gradient(from_200deg,#111318,#16a34a,#4ade80,#111318)]">
        <span className="size-[0.38em] rounded-full bg-white" />
      </span>
      <span>Pondi<span className="text-won">Faza</span></span>
    </span>
  );
}
