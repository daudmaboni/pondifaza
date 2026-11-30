import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { currentUser } from "@/lib/auth";
import { DEMO_ADMIN_PASSWORD, DEMO_MODE } from "@/lib/config";
import { AdminLoginForm } from "./AdminLoginForm";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.adminLogin, robots: { index: false } };
}

export default async function AdminLogin() {
  const user = await currentUser();
  const t = await getT();
  if (user?.isAdmin) redirect("/admin");
  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/ingia" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-xl bg-white/10"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">{t.adminLogin.title}</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-5">
        <p className="text-sm text-ink-2">{t.adminLogin.intro}</p>
        {DEMO_MODE && (
          <p className="rounded-xl bg-accent/30 px-3 py-2 text-[13px] text-ink">
            {t.adminLogin.demo("0700 000 000", DEMO_ADMIN_PASSWORD)}
          </p>
        )}
        <AdminLoginForm />
      </main>
    </>
  );
}
