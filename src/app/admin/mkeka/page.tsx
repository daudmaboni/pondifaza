import { addDays, dayLabel, tzDate } from "@/lib/format";
import { usingSampleFootballData } from "@/lib/football";
import { SlipBuilder } from "./SlipBuilder";
import { AdminTitle } from "../ui";

export default function PostSlip() {
  const today = tzDate();
  const dates = [
    { value: today, label: `Leo · ${dayLabel(today)}` },
    { value: addDays(today, 1), label: `Kesho · ${dayLabel(addDays(today, 1))}` },
  ];
  return (
    <div className="flex flex-col gap-3">
      <AdminTitle title="Post mkeka" />
      {usingSampleFootballData && (
        <p className="rounded-2xl bg-tag px-4 py-3 text-sm font-semibold text-tag-ink">Mechi ni za mfano. Weka API_FOOTBALL_KEY kupata mechi halisi.</p>
      )}
      <SlipBuilder dates={dates} />
    </div>
  );
}
