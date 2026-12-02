"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, useTappedTab } from "./BottomNav";
import { PendingHint } from "./PendingHint";
import { LangSwitch } from "./LangSwitch";
import { ThemeSwitch } from "./ThemeSwitch";
import { useT } from "./LangProvider";
import { Logo } from "./Logo";

/**
 * Top bar for laptops and desktops (lg and up). Phones keep the bottom tabs;
 * on a wide screen the menu belongs at the top, next to the logo.
 */
export function DesktopNav({ user }: { user: { firstName: string; vip: boolean } | null }) {
  const path = usePathname();
  const t = useT();
  const active = useTappedTab(path);
  return (
    <header className="glass-forest sticky top-0 z-30 hidden lg:block">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-8 px-5">
        <Link href="/" aria-label="PondiFaza"><Logo className="text-[24px]" /></Link>
        <nav aria-label={t.nav.aria} className="glass-track flex items-center gap-1 rounded-full p-1">
          {NAV_ITEMS.map(({ href, label, Icon, match }) => {
            const on = active.is(href, match);
            return (
              <Link
                key={href}
                href={href}
                prefetch
                onClick={() => active.tap(href)}
                aria-current={match(path) ? "page" : undefined}
                className={`press relative flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-medium transition-colors ${
                  on ? "glass-lens text-ink" : "text-muted hover:bg-card/60 hover:text-ink"
                }`}
              >
                <Icon size={18} />
                {t.nav[label]}
                <PendingHint />
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <ThemeSwitch desktop />
          <LangSwitch desktop />
          {user ? (
            <Link href="/akaunti" className={`press flex h-11 items-center rounded-full px-4 text-sm font-semibold ${user.vip ? "forest" : "soft-btn"}`}>
              {user.vip ? <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-gem" aria-hidden />VIP</span> : user.firstName}
            </Link>
          ) : (
            <Link href="/jisajili" className="press flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-on-accent">
              {t.common.signup}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
