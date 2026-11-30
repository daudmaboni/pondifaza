import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminTabs } from "./AdminTabs";
import { DEMO_MODE } from "@/lib/config";
import { Logo } from "@/components/Logo";
import { BallIcon } from "@/components/icons";
import { LangSwitch } from "@/components/LangSwitch";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { getLang } from "@/lib/lang";
import { adminDict } from "@/lib/i18n-admin";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/**
 * Same soft-card look as the customer pages: light page, frosted top bar,
 * wordmark, pill tabs with a white "lens" on the current one.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const a = adminDict[await getLang()];
  return (
    <div className="field min-h-dvh pb-16">
      {DEMO_MODE && (
        <p className="bg-field-deep px-4 py-1.5 text-center text-[11px] font-semibold text-white">{a.demoBanner}</p>
      )}
      <header className="glass-forest sticky top-0 z-30">
        <div className="mx-auto max-w-3xl px-3 pt-[max(env(safe-area-inset-top),14px)] pb-3 lg:px-5">
          <div className="flex items-center gap-2">
            <Link href="/admin" aria-label="PondiFaza admin" className="mr-auto flex items-center gap-2">
              <Logo className="text-[clamp(21px,6.2vw,24px)]" />
              <span className="hidden rounded-full bg-accent px-2.5 py-1 sm:inline text-[11px] font-semibold tracking-wide text-on-accent">ADMIN</span>
            </Link>
            <ThemeSwitch desktop />
            <LangSwitch desktop />
            {/* Phones: icon only, so the top bar fits on a 360px screen. */}
            <Link href="/" aria-label={a.viewSite} className="press soft-btn flex h-11 min-w-11 flex-none items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold sm:px-4">
              <BallIcon size={18} className="sm:hidden" />
              <span className="hidden sm:inline">{a.viewSite}</span>
            </Link>
          </div>
          <AdminTabs />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-3 pt-4 lg:px-5 lg:pt-6">{children}</main>
    </div>
  );
}
