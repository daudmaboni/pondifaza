"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Dashibodi" },
  { href: "/admin/mkeka", label: "Post mkeka" },
  { href: "/admin/malipo", label: "Malipo" },
  { href: "/admin/matokeo", label: "Matokeo" },
  { href: "/admin/wateja", label: "Wateja" },
];

/** Pill track like the customer DesktopNav: the current tab sits in a white lens. */
export function AdminTabs() {
  const path = usePathname();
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
              className={`press flex h-10 flex-none items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                on ? "glass-lens text-ink" : "text-muted hover:bg-white/60 hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
