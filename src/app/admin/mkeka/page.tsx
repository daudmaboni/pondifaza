import { addDays, dayLabel, tzDate } from "@/lib/format";
import { usingSampleFootballData } from "@/lib/football";
import { SlipBuilder } from "./SlipBuilder";

export default function PostSlip() {
  const today = tzDate();
  const dates = [
    { value: today, label: `Leo · ${dayLabel(today)}` },
    { value: addDays(today, 1), label: `Kesho · ${dayLabel(addDays(today, 1))}` },
  ];
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl font-extrabold">POST MKEKA</h1>
      {usingSampleFootballData && (
        <p className="rounded-xl bg-[#FFF4C2] px-3 py-2 text-sm">Mechi ni za mfano. Weka API_FOOTBALL_KEY kupata mechi halisi.</p>
      )}
      <SlipBuilder dates={dates} />
    </div>
  );
}
