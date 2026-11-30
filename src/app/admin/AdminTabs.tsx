"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { adminDict } from "@/lib/i18n-admin";

/**
 * Each section has its own colour so they feel different at a glance:
 * a dot on every tab, and the current tab fills with a soft tint of it.
 * Theme colours (var(...)) so the tabs read in both light and dark mode.
 */
const TABS = [
  { href: "/admin", key: "home", c: "var(--color-ink)" },
  { href: "/admin/mkeka", key: "post", c: "var(--color-won)" },
  { href: "/admin/malipo", key: "payments", c: "#d99a00" },
  { href: "/admin/matokeo", key: "review", c: "var(--color-lost)" },
  { href: "/admin/wateja", key: "customers", c: "#8b5cf6" },
] as const;

const soft = (c: string) => `color-mix(in srgb, ${c} 14%, var(--color-card))`;

export function AdminTabs() {
  const path = usePathname();
  const labels = adminDict[useLang()].tabs;
  return (
    <nav className="-mx-3 mt-3 overflow-x-auto px-3 [scrollbar-width:none] lg:mx-0 lg:px-0" aria-label="Admin">
      <div className="glass-track inline-flex gap-1 rounded-full p-1">
        {TABS.map((t) => {
          const on = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              style={on ? { background: soft(t.c), color: t.c, boxShadow: `inset 0 0 0 1.5px ${t.c}` } : undefined}
              className={`press flex h-10 flex-none items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                on ? "" : "text-muted hover:bg-card/60 hover:text-ink"
              }`}
            >
              <span aria-hidden className="size-2 flex-none rounded-full" style={{ background: t.c }} />
              {labels[t.key]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
