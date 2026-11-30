import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Ingia" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";
  if (await currentUser()) redirect(next);
  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/" aria-label="Rudi" className="press flex size-11 items-center justify-center rounded-xl bg-pitch-2"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">INGIA</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-5">
        <p className="text-sm text-ink-2">Weka namba yako na PIN uliyotengeneza ulipojisajili.</p>
        <LoginForm next={next} />
        <p className="text-center text-[13px] text-muted">
          Huna akaunti? <Link href={`/jisajili?next=${encodeURIComponent(next)}`} className="tap font-extrabold text-pitch">Jisajili bure</Link>
        </p>
        <p className="text-center text-[12px] text-muted">
          <Link href="/ingia/admin" className="tap font-semibold underline">Ingia kama admin</Link>
        </p>
      </main>
    </>
  );
}
