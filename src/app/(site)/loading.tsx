// Show the page's shape while it loads, never a blank screen (Glide rule 12).
import { getT } from "@/lib/lang";

export default async function Loading() {
  const t = await getT();
  return (
    <div className="mx-auto flex max-w-md flex-col lg:max-w-6xl lg:px-8 gap-3 px-3 pt-3.5" aria-busy="true" aria-label={t.common.loading}>
      <div className="h-[120px] bg-field-deep -mx-3 -mt-3.5 mb-1" />
      <div className="skeleton h-[118px]" />
      <div className="skeleton h-[360px]" />
      <div className="skeleton h-[250px]" />
    </div>
  );
}
