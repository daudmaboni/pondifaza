"use client";

import { useEffect, useState } from "react";
import { LANG_COOKIE } from "@/lib/i18n";

/**
 * Shared by app/error.tsx and app/global-error.tsx.
 *
 * Almost every crash we have seen is a tab that was opened before a new
 * version went live: it asks for a JS file or a server action that the new
 * version no longer has. A full reload fixes that, so we reload once on our
 * own. If the page breaks again within RELOAD_WINDOW, it is a real bug, so we
 * stop and show the Reload / Back screen instead of looping.
 */
const KEY = "pf:auto-reload-at";
const RELOAD_WINDOW = 20_000;

function readLang(): "sw" | "en" {
  try {
    return document.cookie.split("; ").includes(`${LANG_COOKIE}=sw`) ? "sw" : "en";
  } catch {
    return "en";
  }
}

const TEXT = {
  en: { title: "This page couldn't load", body: "Reload to try again, or go back.", reload: "Reload", back: "Back", fixing: "Updating to the latest version…" },
  sw: { title: "Ukurasa huu haukufunguka", body: "Pakia upya ujaribu tena, au rudi nyuma.", reload: "Pakia upya", back: "Rudi", fixing: "Inasasisha toleo jipya…" },
} as const;

function reloadedJustNow(): boolean {
  try {
    return Date.now() - Number(sessionStorage.getItem(KEY) || 0) < RELOAD_WINDOW;
  } catch {
    return true; // no storage: never auto-reload, just show the buttons
  }
}

export function RecoverOnError({ error, inline = true }: { error: unknown; inline?: boolean }) {
  // Decided once, in the browser: reload now, or (if we just did) give up.
  const [gaveUp] = useState(() => typeof window === "undefined" || reloadedJustNow());
  const [lang] = useState<"sw" | "en">(() => (typeof document === "undefined" ? "en" : readLang()));

  useEffect(() => {
    console.error(error);
    if (gaveUp) return;
    try {
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {}
    window.location.reload();
  }, [error, gaveUp]);

  const t = TEXT[lang];
  // Plain inline styles: global-error renders without the site's CSS.
  const btn = { minHeight: 44, padding: "0 20px", borderRadius: 999, fontSize: 15, fontWeight: 600, border: "1px solid currentColor", cursor: "pointer" } as const;
  return (
    <div
      role="alert"
      style={{
        minHeight: inline ? "60dvh" : "100dvh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 12,
        padding: 24,
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {gaveUp ? (
        <>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>{t.title}</h1>
          <p style={{ margin: 0, opacity: 0.75 }}>{t.body}</p>
          <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
            <button type="button" style={{ ...btn, background: "#111", color: "#fff", borderColor: "#111" }} onClick={() => window.location.reload()}>
              {t.reload}
            </button>
            <button type="button" style={{ ...btn, background: "transparent", color: "inherit" }} onClick={() => history.back()}>
              {t.back}
            </button>
          </div>
        </>
      ) : (
        <p style={{ margin: 0, opacity: 0.75 }}>{t.fixing}</p>
      )}
    </div>
  );
}
