"use client";

import { THEME_BAR, THEME_COOKIE, type Theme } from "@/lib/theme";
import { MoonIcon, SunIcon } from "./icons";
import { useT } from "./LangProvider";

/**
 * Sun / moon button. Flips the theme instantly on this page and saves the
 * choice for a year. Which icon shows is decided by CSS (dark: variant), so
 * the server and the browser always render the same markup.
 */
export function ThemeSwitch({ desktop = false }: { desktop?: boolean }) {
  const t = useT();

  function toggle() {
    const d = document.documentElement;
    const next: Theme = d.getAttribute("data-theme") === "dark" ? "light" : "dark";
    d.setAttribute("data-theme", next);
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", THEME_BAR[next]));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t.common.theme}
      title={t.common.theme}
      className={`press glass-track flex size-10 flex-none items-center justify-center rounded-full text-ink-2 hover:text-ink ${desktop ? "" : "lg:hidden"}`}
    >
      <MoonIcon size={18} className="dark:hidden" />
      <SunIcon size={18} className="hidden dark:block" />
    </button>
  );
}
