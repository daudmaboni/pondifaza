"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LANG, dict, type Dict, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>(DEFAULT_LANG);

/** Set once in the root layout from the cookie, so client components render in the same language as the server. */
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
export const useT = (): Dict => dict[useContext(LangContext)];
