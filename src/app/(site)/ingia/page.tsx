import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.login };
}

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const t = await getT();
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";
  if (await currentUser()) redirect(next);
  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-xl bg-white/10"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">{t.login.title}</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-md lg:max-w-xl lg:pt-8 flex-col gap-4 px-4 pt-5">
        <p className="text-sm text-ink-2">{t.login.intro}</p>
        <LoginForm next={next} />
        <p className="text-center text-[13px] text-muted">
          {t.login.noAccount} <Link href={`/jisajili?next=${encodeURIComponent(next)}`} className="tap font-extrabold text-pitch">{t.common.signupFree}</Link>
        </p>
        <p className="text-center text-[12px] text-muted">
          <Link href="/ingia/admin" className="tap font-semibold underline">{t.login.adminLink}</Link>
        </p>
      </main>
    </>
  );
}
