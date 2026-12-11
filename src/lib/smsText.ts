import "server-only";
import { tzDate } from "./format";

/**
 * Texts the site sends by SMS (sender PONDIFAZA). Always Swahili, plain GSM
 * characters only (no emoji) so each fits in one 160-character SMS.
 */

const SITE = (process.env.URL || "https://pondifazabet.netlify.app").replace(/^https?:\/\//, "").replace(/\/$/, "");

/** 2026-12-11T... (any ISO) → 11/12/2026 in Tanzania time. */
const dmy = (iso: string) => tzDate(0, new Date(iso)).split("-").reverse().join("/");

function dayWord(date: string) {
  if (date === tzDate()) return "wa leo";
  if (date === tzDate(1)) return "wa kesho";
  return `wa ${date.split("-").reverse().join("/")}`;
}

export const smsText = {
  vipSlip: (date: string, matches: number, totalOdds: number) =>
    `PondiFaza: Mkeka wa VIP ${dayWord(date)} uko tayari! Mechi ${matches}, odds ${totalOdds.toFixed(2)}. Fungua: ${SITE}/vip`,
  vipActive: (endsAt: string) => `PondiFaza: Malipo yamethibitishwa. VIP yako iko hai mpaka ${dmy(endsAt)}. Karibu! ${SITE}/vip`,
  vipGranted: (endsAt: string) => `PondiFaza: Umepewa VIP mpaka ${dmy(endsAt)}. Fungua mikeka: ${SITE}/vip`,
};
