import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";
import { getT } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).meta.how };
}

// Published settlement rules: customers can check exactly how a pick is judged.
export default async function HowItWorks() {
  const t = await getT();
  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/matokeo" aria-label={t.common.back} className="press flex size-11 items-center justify-center rounded-xl bg-white/10"><BackIcon size={20} /></Link>
          <h1 className="font-display text-[clamp(19px,6vw,24px)] leading-tight font-extrabold">{t.how.title}</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-md lg:max-w-xl lg:pt-8 flex-col gap-2 px-3.5 pt-4">
        {t.how.rules.map(([title, body], i) => (
          <section key={title} className="flex gap-3 rounded-2xl bg-card p-4">
            <span className="flex size-7 flex-none items-center justify-center rounded-full bg-pitch text-xs font-extrabold text-white">{i + 1}</span>
            <div>
              <h2 className="font-bold">{title}</h2>
              <p className="text-sm text-ink-2">{body}</p>
            </div>
          </section>
        ))}
        <p className="px-2 pt-2 text-center text-xs text-muted">
          {t.how.footer}
        </p>
      </main>
    </>
  );
}
