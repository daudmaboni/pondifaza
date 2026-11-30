"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./BottomNav";
import { LangSwitch } from "./LangSwitch";
import { useT } from "./LangProvider";

/**
 * Top bar for laptops and desktops (lg and up). Phones keep the bottom tabs;
 * on a wide screen the menu belongs at the top, next to the logo.
 */
export function DesktopNav({ user }: { user: { firstName: string; vip: boolean } | null }) {
  const path = usePathname();
  const t = useT();
  return (
    <header className="sticky top-0 z-30 hidden border-b border-white/10 bg-field-deep/85 backdrop-blur-md lg:block">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-8 px-8">
        <Link href="/" className="font-display text-[28px] font-extrabold tracking-wide text-white">
          PONDI<span className="text-accent">FAZA</span>
        </Link>
        <nav aria-label={t.nav.aria} className="flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, Icon, match }) => {
            const on = match(path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={`press flex h-11 items-center gap-2 rounded-xl px-3.5 text-[15px] font-bold transition-colors ${
                  on ? "bg-white/10 text-accent" : "text-on-field-2 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={18} />
                {t.nav[label]}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <LangSwitch desktop />
          {user ? (
            <Link href="/akaunti" className="press flex h-11 items-center rounded-xl bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/15">
              {user.vip ? "VIP ✓" : user.firstName}
            </Link>
          ) : (
            <Link href="/jisajili" className="press flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-extrabold text-vip">
              {t.common.signup}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
