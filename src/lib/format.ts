import type { Selection } from "./types";
import { TIMEZONE } from "./config";
import { DEFAULT_LANG, dict, type Lang } from "./i18n";

/** Date in Tanzania as YYYY-MM-DD, shifted by whole days. */
export function tzDate(offsetDays = 0, from: Date = new Date()): string {
  const d = new Date(from.getTime() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(d);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function timeHM(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date(iso));
}

/** "Jumamosi, 28 Nov" / "Saturday, 28 Nov" style label for a YYYY-MM-DD date. */
export function dayLabel(date: string, lang: Lang = DEFAULT_LANG): string {
  const { days, months } = dict[lang].date;
  const d = new Date(`${date}T12:00:00Z`);
  return `${days[d.getUTCDay()]}, ${d.getUTCDate()} ${months[d.getUTCMonth()].slice(0, 3)}`;
}

export function longDate(iso: string, lang: Lang = DEFAULT_LANG): string {
  const date = tzDate(0, new Date(iso));
  const d = new Date(`${date}T12:00:00Z`);
  return `${d.getUTCDate()} ${dict[lang].date.months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function monthName(month: number, lang: Lang = DEFAULT_LANG): string {
  return dict[lang].date.months[month];
}

export function tzs(amount: number): string {
  return `TSh ${amount.toLocaleString("en-US")}`;
}

export function odds(n: number): string {
  return n.toFixed(2);
}

/** Accepts 07XX…, 7XX…, 2557XX… or +2557XX… and returns +2557XXXXXXXX, or null. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("255")) local = local.slice(3);
  if (local.startsWith("0")) local = local.slice(1);
  if (!/^[67]\d{8}$/.test(local)) return null;
  return `+255${local}`;
}

export function maskPhone(phone: string): string {
  return phone.replace(/^\+255(\d{3})\d{3}(\d{3})$/, "+255 $1 *** $2");
}

/** Label for a pick in the visitor's language, using team names where it helps. */
export function selectionLabel(s: Selection, home: string, away: string, lang: Lang = DEFAULT_LANG): string {
  const t = dict[lang].pick;
  const team = (x: "home" | "away") => (x === "home" ? home : away);
  switch (s.market) {
    case "1x2":
      return s.outcome === "draw" ? t.draw : t.win(team(s.outcome));
    case "dc":
      return { "1X": t.homeOrDraw(home), X2: t.awayOrDraw(away), "12": t.noDraw }[s.outcome];
    case "ou":
      return t.goals(s.side === "over", s.line);
    case "btts":
      return s.outcome === "yes" ? t.bttsYes : t.bttsNo;
    case "dnb":
      return t.dnb(team(s.outcome));
    case "team_ou":
      return t.teamGoals(team(s.team), s.side === "over", s.line);
  }
}

export function initials(name: string): string {
  const clean = name.replace(/[^A-Za-z ]/g, "").trim();
  return (clean.slice(0, 3) || "?").toUpperCase();
}

/** Whole days from now until an ISO date (rounded up). */
export function daysUntil(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}
