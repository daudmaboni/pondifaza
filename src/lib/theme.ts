/**
 * Light / dark theme. The choice lives in a cookie so the server can render
 * the right colours straight away; with no choice the phone's setting decides
 * (worked out by THEME_SCRIPT before the page paints, so there is no flash).
 */
export type Theme = "light" | "dark";
export const THEME_COOKIE = "pf_theme";
export const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark";

/** Browser bar colour for each theme (matches --color-ground). */
export const THEME_BAR: Record<Theme, string> = { light: "#e9edf2", dark: "#0d0f13" };

/** Runs in <head> before first paint. Kept tiny and dependency-free. */
export const THEME_SCRIPT = `(function(){try{var d=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");function bar(t){document.querySelectorAll('meta[name="theme-color"]').forEach(function(e){e.setAttribute("content",t==="dark"?"${THEME_BAR.dark}":"${THEME_BAR.light}")})}function sys(){if(document.cookie.indexOf("${THEME_COOKIE}=")<0){var t=m.matches?"dark":"light";d.setAttribute("data-theme",t);bar(t)}}if(!d.getAttribute("data-theme"))sys();else bar(d.getAttribute("data-theme"));m.addEventListener&&m.addEventListener("change",sys)}catch(e){}})();`;
