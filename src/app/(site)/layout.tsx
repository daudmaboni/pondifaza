import { BottomNav } from "@/components/BottomNav";
import { DesktopNav } from "@/components/DesktopNav";
import { currentUser, vipUntil } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/config";
import { getT } from "@/lib/lang";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  const user = await currentUser();
  const vipEnd = await vipUntil(user);
  return (
    <div className="field min-h-dvh pb-24 lg:pb-16">
      {DEMO_MODE && (
        <p className="bg-field-deep px-4 py-1.5 text-center text-[11px] font-semibold text-white">
          {t.common.demoBanner}
        </p>
      )}
      <DesktopNav user={user ? { firstName: user.name.split(" ")[0], vip: Boolean(vipEnd) } : null} />
      {children}
      <BottomNav />
    </div>
  );
}
