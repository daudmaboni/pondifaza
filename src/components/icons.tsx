// Small inline stroke icons (no icon library: fewer kilobytes on slow data).
type P = { className?: string; size?: number };
const base = (size = 22) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const BallIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7l4 3-1.5 5h-5L8 10z" /></svg>
);
export const CrownIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z" /></svg>
);
export const ChartIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
);
export const UserIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const LockIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
);
export const CheckIcon = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={3} className={className}><path d="M5 12l5 5L20 7" /></svg>
);
export const BackIcon = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={2.5} className={className}><path d="M15 6l-6 6 6 6" /></svg>
);
export const ChevronIcon = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={2.5} className={className}><path d="M6 9l6 6 6-6" /></svg>
);
export const CloseIcon = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={2.5} className={className}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const ClockIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);

/** Round soft chip holding a faceted gold gem (the VIP mark). */
export const GemChip = ({ size = 44, className = "" }: { size?: number; className?: string }) => (
  <span aria-hidden className={`gem-chip flex flex-none items-center justify-center rounded-full ${className}`} style={{ width: size, height: size }}>
    <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24">
      <defs>
        <linearGradient id="pf-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".5" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#b7791f" />
        </linearGradient>
      </defs>
      <path d="M7 3h10l5 6-10 12L2 9z" fill="url(#pf-gem)" />
      <path d="M2 9h20M7 3l5 6 5-6M12 9v12" stroke="#fff" strokeOpacity=".5" strokeWidth="1" fill="none" />
    </svg>
  </span>
);
export const MoonIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
);
export const SunIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
