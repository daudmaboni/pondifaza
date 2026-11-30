"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BallIcon, ChartIcon, CrownIcon, UserIcon } from "./icons";
import { useT } from "./LangProvider";
import type { Dict } from "@/lib/i18n";

// Bottom menu: the thumb zone on a phone (Glide: design for the thumb).
// Pages opened from a tab keep that tab lit (e.g. /lipa keeps VIP lit).
export const NAV_ITEMS = [
  { href: "/", label: "today", Icon: BallIcon, match: (p: string) => p === "/" },
  { href: "/vip", label: "vip", Icon: CrownIcon, match: (p: string) => p.startsWith("/vip") || p.startsWith("/lipa") },
  { href: "/matokeo", label: "results", Icon: ChartIcon, match: (p: string) => p.startsWith("/matokeo") || p.startsWith("/jinsi") },
  { href: "/akaunti", label: "account", Icon: UserIcon, match: (p: string) => ["/akaunti", "/ingia", "/jisajili"].some((x) => p.startsWith(x)) },
] satisfies { label: keyof Omit<Dict["nav"], "aria">; [k: string]: unknown }[];

export function BottomNav() {
  const path = usePathname();
  const t = useT();
  return (
    <nav
      aria-label={t.nav.aria}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(env(safe-area-inset-bottom),10px)] lg:hidden"
    >
      <div className="glass-light pointer-events-auto mx-auto flex max-w-md rounded-full p-1.5">
        {NAV_ITEMS.map(({ href, label, Icon, match }) => {
          const on = match(path);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              aria-current={on ? "page" : undefined}
              className={`press flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium transition-colors ${
                on ? `${label === "vip" ? "forest text-white" : "bg-accent text-on-accent"} shadow-[0_6px_14px_-6px_rgba(17,19,24,0.55)]` : "text-ink-2"
              }`}
            >
              <span className="flex h-6 items-center justify-center"><Icon size={20} /></span>
              {t.nav[label]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
