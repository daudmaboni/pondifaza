"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLang } from "@/app/actions/lang";
import { LANGS } from "@/lib/i18n";
import { useLang, useT } from "./LangProvider";

/**
 * SW | EN pill. The choice is saved in a cookie, so the next visit (and the
 * server) already knows it. Tap feedback is instant; the page re-renders after.
 */
export function LangSwitch({ tone = "dark", desktop = false }: { tone?: "dark" | "light"; desktop?: boolean }) {
  const lang = useLang();
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();

  function choose(l: string) {
    if (l === lang || pending) return;
    start(async () => {
      await setLang(l);
      router.refresh();
    });
  }

  const wrap = tone === "dark" ? "bg-white/10" : "bg-ground";
  const off = tone === "dark" ? "text-on-field-2" : "text-muted";
  return (
    <div role="group" aria-label={t.common.langSwitch} aria-busy={pending} className={`flex flex-none rounded-full p-[3px] ${desktop ? "" : "lg:hidden"} ${wrap} ${pending ? "opacity-70" : ""}`}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={l === lang}
          lang={l}
          className={`press flex min-h-[34px] min-w-[38px] items-center justify-center rounded-full px-2 text-[12px] font-semibold uppercase ${
            l === lang ? "bg-white text-ink shadow-sm" : off
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
