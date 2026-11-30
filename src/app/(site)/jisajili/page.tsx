import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { currentUser } from "@/lib/auth";
import { SignupForm } from "./SignupForm";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.signup };
}

export default async function Signup({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string }> }) {
  const sp = await searchParams;
  const t = await getT();
  const mode = sp.mode === "reset" ? "reset" : "signup";
  const next = sp.next?.startsWith("/") ? sp.next : "/";
  if (mode === "signup" && (await currentUser())) redirect(next);

  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-xl bg-white/10"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">{mode === "reset" ? t.signup.titleReset : t.signup.title}</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-md lg:max-w-xl lg:pt-8 flex-col gap-4 px-4 pt-5">
        <p className="text-sm text-ink-2">
          {mode === "reset" ? t.signup.introReset : t.signup.intro}
        </p>
        <SignupForm mode={mode} next={next} />
        {mode === "signup" && (
          <p className="text-center text-[13px] text-muted">
            {t.signup.haveAccount} <Link href={`/ingia?next=${encodeURIComponent(next)}`} className="tap font-extrabold text-pitch">{t.signup.loginWithPin}</Link>
          </p>
        )}
        <p className="text-center text-[11px] text-muted">{t.signup.age}</p>
      </main>
    </>
  );
}
