/** PondiFaza wordmark: a small gradient mark, "Pondi" in white, "Faza" in mint. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display font-semibold tracking-[-0.03em] text-white ${className}`}>
      <span aria-hidden className="relative flex size-[1.05em] flex-none items-center justify-center rounded-full bg-[conic-gradient(from_200deg,#0c5a42,#4fcf98,#14916a,#0c5a42)]">
        <span className="size-[0.38em] rounded-full bg-forest" />
      </span>
      <span>Pondi<span className="text-mint">Faza</span></span>
    </span>
  );
}
