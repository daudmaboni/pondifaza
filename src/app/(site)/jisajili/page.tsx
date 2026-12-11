import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { currentUser } from "@/lib/auth";
import { SignupForm } from "./SignupForm";
import { CodeForm } from "./CodeForm";
import { smsConfigured } from "@/lib/sms";
import { DEMO_MODE } from "@/lib/config";
import { getT } from "@/lib/lang";
import { SUPPORT_WHATSAPP } from "@/lib/config";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.signup };
}

export default async function Signup({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string }> }) {
  const sp = await searchParams;
  const t = await getT();
  const mode = sp.mode === "reset" ? "reset" : "signup";
  const next = sp.next?.startsWith("/") ? sp.next : "/";
  if (mode === "signup" && (await currentUser())) redirect(next);
  // SMS codes when a provider is set (demo mode shows the code on screen); otherwise the no-SMS flow.
  const useSms = smsConfigured || DEMO_MODE;
  const waLink = SUPPORT_WHATSAPP
    ? `https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}?text=${encodeURIComponent(t.signup.resetWaMessage)}`
    : null;

  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-full soft-btn"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-medium">{mode === "reset" ? t.signup.titleReset : t.signup.title}</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-3xl lg:max-w-xl lg:pt-8 flex-col gap-4 px-3 pt-5">
        <p className="text-sm text-ink-2">
          {useSms
            ? (mode === "reset" ? t.signup.introResetSms : t.signup.introSms)
            : (mode === "reset" ? t.signup.introReset : t.signup.intro)}
        </p>
        {useSms ? (
          <CodeForm mode={mode} next={next} />
        ) : mode === "reset" ? (
          waLink ? (
            <a href={waLink} className="press flex h-[54px] items-center justify-center rounded-full bg-accent font-semibold text-on-accent">
              {t.signup.resetWaButton}
            </a>
          ) : (
            <p className="card p-5 text-sm text-ink-2">{t.signup.resetNoWa}</p>
          )
        ) : (
          <SignupForm next={next} />
        )}
        {useSms && mode === "reset" && waLink && (
          <a href={waLink} className="tap text-center text-[13px] font-semibold text-pitch">{t.signup.resetWaFallback}</a>
        )}
        {mode === "signup" && (
          <p className="text-center text-[13px] text-muted">
            {t.signup.haveAccount} <Link href={`/ingia?next=${encodeURIComponent(next)}`} className="tap font-semibold text-pitch">{t.signup.loginWithPin}</Link>
          </p>
        )}
        <p className="text-center text-[11px] text-muted">{t.signup.age}</p>
      </main>
    </>
  );
}
