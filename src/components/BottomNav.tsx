"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PendingHint } from "./PendingHint";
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
  const active = useTappedTab(path);
  return (
    <nav
      aria-label={t.nav.aria}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(env(safe-area-inset-bottom),10px)] lg:hidden"
    >
      <div className="glass-light pointer-events-auto mx-auto flex max-w-md rounded-full p-1.5">
        {NAV_ITEMS.map(({ href, label, Icon, match }) => {
          const on = active.is(href, match);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              onClick={() => active.tap(href)}
              aria-current={match(path) ? "page" : undefined}
              className={`press relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium transition-colors ${
                on ? `${label === "vip" ? "forest text-white" : "bg-accent text-on-accent"} shadow-[0_6px_14px_-6px_rgba(17,19,24,0.55)]` : "text-ink-2"
              }`}
            >
              <span className="flex h-6 items-center justify-center"><Icon size={20} /></span>
              {t.nav[label]}
              <PendingHint />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * The tab you tap lights up at once, before its page arrives (it used to wait
 * for the server, so taps felt ignored). The tap only counts while we are still
 * on the page it was made from; once the URL changes the real path takes over.
 */
export function useTappedTab(path: string) {
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null);
  const pending = tapped && tapped.from === path ? tapped.href : null;
  return {
    tap: (href: string) => setTapped({ href, from: path }),
    is: (href: string, match: (p: string) => boolean) => (pending ? pending === href : match(path)),
  };
}
