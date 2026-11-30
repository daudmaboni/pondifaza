// Show the page's shape while it loads, never a blank screen (Glide rule 12).
import { getT } from "@/lib/lang";

export default async function Loading() {
  const t = await getT();
  return (
    <div className="mx-auto flex max-w-3xl flex-col lg:max-w-6xl lg:px-5 gap-3 px-3 pt-5" aria-busy="true" aria-label={t.common.loading}>
      <div className="skeleton mt-10 mb-3 h-9 w-44 !rounded-full" />
      <div className="skeleton h-[118px]" />
      <div className="skeleton h-[360px]" />
      <div className="skeleton h-[250px]" />
    </div>
  );
}
