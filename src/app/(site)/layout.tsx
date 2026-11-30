import { BottomNav } from "@/components/BottomNav";
import { DEMO_MODE } from "@/lib/config";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-24">
      {DEMO_MODE && (
        <p className="bg-ink px-4 py-1.5 text-center text-[11px] font-semibold text-white">
          Toleo la majaribio · data ni ya mfano
        </p>
      )}
      {children}
      <BottomNav />
    </div>
  );
}
