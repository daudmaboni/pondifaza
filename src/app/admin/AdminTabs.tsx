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

export function AdminTabs() {
  const path = usePathname();
  return (
    <nav className="mt-2 flex gap-1 overflow-x-auto" aria-label="Admin">
      {TABS.map((t) => {
        const on = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 flex-none items-center px-3 text-sm font-semibold ${
              on ? "text-accent shadow-[inset_0_-3px_0_var(--color-accent)]" : "text-pitch-ink"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
