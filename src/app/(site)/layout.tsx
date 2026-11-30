import { BottomNav } from "@/components/BottomNav";
import { DEMO_MODE } from "@/lib/config";
import { getT } from "@/lib/lang";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <div className="field min-h-dvh pb-24">
      {DEMO_MODE && (
        <p className="bg-field-deep px-4 py-1.5 text-center text-[11px] font-semibold text-white">
          {t.common.demoBanner}
        </p>
      )}
      {children}
      <BottomNav />
    </div>
  );
}
