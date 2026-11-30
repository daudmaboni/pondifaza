import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { currentUser } from "@/lib/auth";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = { title: "Jisajili" };

export default async function Signup({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string }> }) {
  const sp = await searchParams;
  const mode = sp.mode === "reset" ? "reset" : "signup";
  const next = sp.next?.startsWith("/") ? sp.next : "/";
  if (mode === "signup" && (await currentUser())) redirect(next);

  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/" aria-label="Rudi" className="press flex size-11 items-center justify-center rounded-xl bg-pitch-2"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">{mode === "reset" ? "WEKA PIN MPYA" : "JISAJILI"}</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-5">
        <p className="text-sm text-ink-2">
          {mode === "reset"
            ? "Tutakutumia code kwa SMS kuthibitisha namba yako, kisha utaweka PIN mpya."
            : "Jina na namba ya simu tu. Hakuna email wala password ndefu."}
        </p>
        <SignupForm mode={mode} next={next} />
        {mode === "signup" && (
          <p className="text-center text-[13px] text-muted">
            Una akaunti? <Link href={`/ingia?next=${encodeURIComponent(next)}`} className="tap font-extrabold text-pitch">Ingia kwa PIN</Link>
          </p>
        )}
        <p className="text-center text-[11px] text-muted">Ukijisajili unathibitisha una miaka 18 au zaidi.</p>
      </main>
    </>
  );
}
