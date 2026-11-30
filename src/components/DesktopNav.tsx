"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./BottomNav";
import { LangSwitch } from "./LangSwitch";
import { useT } from "./LangProvider";
import { Logo } from "./Logo";

/**
 * Top bar for laptops and desktops (lg and up). Phones keep the bottom tabs;
 * on a wide screen the menu belongs at the top, next to the logo.
 */
export function DesktopNav({ user }: { user: { firstName: string; vip: boolean } | null }) {
  const path = usePathname();
  const t = useT();
  return (
    <header className="sticky top-0 z-30 hidden border-b border-white/[0.08] bg-forest lg:block">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-8 px-8">
        <Link href="/" aria-label="PondiFaza"><Logo className="text-[24px]" /></Link>
        <nav aria-label={t.nav.aria} className="flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, Icon, match }) => {
            const on = match(path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={`press flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-medium transition-colors ${
                  on ? "bg-white/10 text-white" : "text-on-field-2 hover:bg-white/5 hover:text-white"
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
            <Link href="/akaunti" className="press flex h-11 items-center rounded-full bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15">
              {user.vip ? "VIP ✓" : user.firstName}
            </Link>
          ) : (
            <Link href="/jisajili" className="press flex h-11 items-center rounded-full bg-mint px-5 text-sm font-semibold text-forest">
              {t.common.signup}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
