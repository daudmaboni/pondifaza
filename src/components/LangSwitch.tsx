"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANGS, LANG_COOKIE } from "@/lib/i18n";
import { useLang, useT } from "./LangProvider";

function saveLang(l: string) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/**
 * SW | EN pill. The choice is saved in a cookie right here in the browser (no
 * server action), so a tab opened before a new version went live keeps working.
 * The server reads the cookie on the refresh that follows.
 */
export function LangSwitch({ tone = "dark", desktop = false }: { tone?: "dark" | "light"; desktop?: boolean }) {
  const lang = useLang();
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();

  function choose(l: string) {
    if (l === lang || pending) return;
    saveLang(l);
    start(() => router.refresh());
  }

  const wrap = tone === "dark" ? "glass-track" : "bg-ground";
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
            l === lang ? "glass-lens text-ink" : off
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
