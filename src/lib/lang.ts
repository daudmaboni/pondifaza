import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, dict, isLang, type Dict, type Lang } from "./i18n";

/** The visitor's language, from the cookie the SW/EN switch sets. Kiswahili by default. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : DEFAULT_LANG;
}

export async function getT(): Promise<Dict> {
  return dict[await getLang()];
}
