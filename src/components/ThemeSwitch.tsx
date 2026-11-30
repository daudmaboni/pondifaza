"use client";

import { useEffect, useState } from "react";
import { THEME_BAR, THEME_COOKIE, type Theme } from "@/lib/theme";
import { MoonIcon, SunIcon } from "./icons";
import { useT } from "./LangProvider";

/** Flip light/dark on this page and save the choice for a year. */
function applyTheme() {
  const d = document.documentElement;
  const next: Theme = d.getAttribute("data-theme") === "dark" ? "light" : "dark";
  d.setAttribute("data-theme", next);
  document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", THEME_BAR[next]));
}

/**
 * Sun / moon button. Flips the theme instantly on this page and saves the
 * choice for a year. Which icon shows is decided by CSS (dark: variant), so
 * the server and the browser always render the same markup.
 */
export function ThemeSwitch({ desktop = false }: { desktop?: boolean }) {
  const t = useT();

  return (
    <button
      type="button"
      onClick={applyTheme}
      aria-label={t.common.theme}
      title={t.common.theme}
      className={`press glass-track flex size-10 flex-none items-center justify-center rounded-full text-ink-2 hover:text-ink ${desktop ? "" : "lg:hidden"}`}
    >
      <MoonIcon size={18} className="dark:hidden" />
      <SunIcon size={18} className="hidden dark:block" />
    </button>
  );
}

/**
 * Full-width settings row with an on/off switch for dark mode. The whole row is
 * the tap target. The knob position comes from CSS (dark: variant) so server and
 * browser markup match; aria-checked is synced after mount.
 */
export function ThemeRow() {
  const t = useT();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const d = document.documentElement;
    const read = () => setDark(d.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(d, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={applyTheme}
      className="press flex w-full items-center justify-between card px-4 py-3 text-left text-sm font-semibold"
    >
      <span>{t.common.darkMode}</span>
      <span aria-hidden className="relative flex h-[34px] w-[58px] flex-none items-center rounded-full bg-field-2 p-[3px] transition-colors duration-200 dark:bg-won">
        <span className="flex size-7 items-center justify-center rounded-full bg-white text-ink-2 shadow-sm transition-transform duration-200 ease-out dark:translate-x-6 dark:text-[#0f1115]">
          <SunIcon size={14} className="dark:hidden" />
          <MoonIcon size={14} className="hidden dark:block" />
        </span>
      </span>
    </button>
  );
}
