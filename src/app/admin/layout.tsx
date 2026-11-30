import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminTabs } from "./AdminTabs";
import { DEMO_MODE } from "@/lib/config";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 bg-pitch text-white">
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <div className="flex items-center justify-between">
            <Link href="/admin" className="font-display text-2xl font-medium">
              PONDI<span className="text-accent">FAZA</span> <span className="text-sm text-pitch-ink">admin{DEMO_MODE ? " · demo" : ""}</span>
            </Link>
            <Link href="/" className="tap text-sm font-semibold text-pitch-ink">Ona site →</Link>
          </div>
          <AdminTabs />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-3 py-4">{children}</main>
    </div>
  );
}
