import { addDays, dayLabel, tzDate } from "@/lib/format";
import { usingSampleFootballData } from "@/lib/football";
import { SlipBuilder } from "./SlipBuilder";
import { AdminTitle } from "../ui";
import { getLang } from "@/lib/lang";
import { adminDict } from "@/lib/i18n-admin";

export default async function PostSlip() {
  const today = tzDate();
  const lang = await getLang();
  const a = adminDict[lang].post;
  const dates = [
    { value: today, label: `${a.today} · ${dayLabel(today, lang)}` },
    { value: addDays(today, 1), label: `${a.tomorrow} · ${dayLabel(addDays(today, 1), lang)}` },
  ];
  return (
    <div className="flex flex-col gap-3">
      <AdminTitle title={a.title} />
      {usingSampleFootballData && (
        <p className="rounded-2xl bg-tag px-4 py-3 text-sm font-semibold text-tag-ink">{a.sampleData}</p>
      )}
      <SlipBuilder dates={dates} />
    </div>
  );
}
