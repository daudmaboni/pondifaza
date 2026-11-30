import type { Selection } from "./types";
import { TIMEZONE } from "./config";

const SW_DAYS = ["Jumapili", "Jumatatu", "Jumanne", "Jumatano", "Alhamisi", "Ijumaa", "Jumamosi"];
const SW_MONTHS = [
  "Januari", "Februari", "Machi", "Aprili", "Mei", "Juni",
  "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba",
];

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

/** "Jumamosi, 28 Nov" style label for a YYYY-MM-DD date. */
export function dayLabel(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return `${SW_DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${SW_MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

export function longDate(iso: string): string {
  const date = tzDate(0, new Date(iso));
  const d = new Date(`${date}T12:00:00Z`);
  return `${d.getUTCDate()} ${SW_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function monthName(month: number): string {
  return SW_MONTHS[month];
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

/** Swahili label for a pick, using team names where it helps. */
export function selectionLabel(s: Selection, home: string, away: string): string {
  const team = (t: "home" | "away") => (t === "home" ? home : away);
  switch (s.market) {
    case "1x2":
      return s.outcome === "draw" ? "Sare (X)" : `${team(s.outcome)} kushinda`;
    case "dc":
      return { "1X": `${home} au sare (1X)`, X2: `${away} au sare (X2)`, "12": "Hakuna sare (12)" }[s.outcome];
    case "ou":
      return `Magoli ${s.side === "over" ? "zaidi ya" : "chini ya"} ${s.line}`;
    case "btts":
      return s.outcome === "yes" ? "Timu zote kufunga" : "Timu zote kufunga: Hapana";
    case "dnb":
      return `${team(s.outcome)} (draw no bet)`;
    case "team_ou":
      return `${team(s.team)} magoli ${s.side === "over" ? "zaidi ya" : "chini ya"} ${s.line}`;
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
