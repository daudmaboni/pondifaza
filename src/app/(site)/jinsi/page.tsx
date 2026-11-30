import Link from "next/link";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { BackIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Jinsi matokeo yanavyowekwa" };

// Published settlement rules: customers can check exactly how a pick is judged.
const RULES: [string, string][] = [
  ["Muda wa kuweka", "Kila mkeka unawekwa kabla ya mechi yake ya kwanza kuanza, na muda huo unaonyeshwa."],
  ["Kufungwa", "Mechi ikianza, pick yake haiwezi kubadilishwa wala kufutwa. Database yenyewe inakataa."],
  ["Matokeo", "Yanatoka kwenye live scores (API-Football) kila dakika 15, si kwa mkono."],
  ["Dakika 90", "Masoko yote yanahesabiwa kwa matokeo ya dakika 90 pamoja na muda wa nyongeza wa refa. Extra time na penalti hazihesabiwi."],
  ["Mkeka mzima", "Mkeka unashinda kama kila pick imeshinda. Pick moja ikiliwa, mkeka umeliwa."],
  ["Void", "Mechi ikiahirishwa au kufutwa, pick inakuwa void, inaondolewa, na odds jumla zinahesabiwa upya. Draw no bet ikiisha sare ni void pia."],
  ["Hali zisizo za kawaida", "Mechi iliyosimamishwa, walkover au ushindi wa mezani inaangaliwa na mtu kwanza, na sababu inaandikwa."],
  ["Rekodi", "Mikeka yote inabaki: iliyoshinda, iliyoliwa na void. Mikeka ya VIP inakuwa wazi kwa wote baada ya kutatuliwa."],
  ["Odds", "Odds ni za makadirio wakati wa kuweka mkeka. Bookmaker wako anaweza kuwa na odds tofauti."],
];

export default function HowItWorks() {
  return (
    <>
      <AppHeader sticky={false}>
        <div className="flex items-center gap-3 pb-4">
          <Link href="/matokeo" aria-label="Rudi" className="press flex size-11 items-center justify-center rounded-xl bg-pitch-2"><BackIcon size={20} /></Link>
          <h1 className="font-display text-2xl font-extrabold">JINSI INAVYOFANYA KAZI</h1>
        </div>
      </AppHeader>
      <main className="mx-auto flex max-w-md flex-col gap-2 px-3.5 pt-4">
        {RULES.map(([title, body], i) => (
          <section key={title} className="flex gap-3 rounded-2xl bg-card p-4">
            <span className="flex size-7 flex-none items-center justify-center rounded-full bg-pitch text-xs font-extrabold text-white">{i + 1}</span>
            <div>
              <h2 className="font-bold">{title}</h2>
              <p className="text-sm text-ink-2">{body}</p>
            </div>
          </section>
        ))}
        <p className="px-2 pt-2 text-center text-xs text-muted">
          Hizi ni rekodi za tips, si faida halisi ya wateja. 18+ tu. Cheza kwa kiasi.
        </p>
      </main>
    </>
  );
}
