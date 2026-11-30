import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminTabs } from "./AdminTabs";
import { DEMO_MODE } from "@/lib/config";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/**
 * Same soft-card look as the customer pages: light page, frosted top bar,
 * wordmark, pill tabs with a white "lens" on the current one.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="field min-h-dvh pb-16">
      {DEMO_MODE && (
        <p className="bg-field-deep px-4 py-1.5 text-center text-[11px] font-semibold text-white">Demo mode · data ni za mfano</p>
      )}
      <header className="glass-forest sticky top-0 z-30">
        <div className="mx-auto max-w-3xl px-3 pt-[max(env(safe-area-inset-top),14px)] pb-3 lg:px-5">
          <div className="flex items-center gap-2">
            <Link href="/admin" aria-label="PondiFaza admin" className="mr-auto flex items-center gap-2">
              <Logo className="text-[clamp(21px,6.2vw,24px)]" />
              <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white">ADMIN</span>
            </Link>
            <Link href="/" className="press soft-btn flex h-11 flex-none items-center rounded-full px-4 text-sm font-semibold">
              Ona site
            </Link>
          </div>
          <AdminTabs />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-3 pt-4 lg:px-5 lg:pt-6">{children}</main>
    </div>
  );
}
