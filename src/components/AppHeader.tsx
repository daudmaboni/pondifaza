"use client";

import { useEffect, useRef, useState } from "react";
import { LangSwitch } from "./LangSwitch";

/**
 * Forest-green top panel. On phones it slides away while scrolling down and comes back
 * on scroll up, so the slip gets the screen (Glide rule 9: give the page back).
 */
/** `langSwitch` puts the SW | EN pill top-right; pages that need that spot place it themselves. */
export function AppHeader({ children, sticky = true, langSwitch = true }: { children: React.ReactNode; sticky?: boolean; langSwitch?: boolean }) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    if (!sticky) return;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last.current) < 8) return;
      setHidden(y > last.current && y > 120);
      last.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sticky]);

  return (
    <header
      className={`forest sticky top-0 z-20 rounded-b-[28px] text-white shadow-[0_8px_24px_-12px_rgba(10,28,20,0.45)] transition-transform duration-300 ease-out lg:static lg:rounded-b-[32px] forest-flat-lg ${
        hidden ? "-translate-y-full lg:translate-y-0" : ""
      }`}
    >
      <div className="mx-auto max-w-md px-4 pt-[max(env(safe-area-inset-top),16px)] lg:max-w-6xl lg:px-8 lg:pt-10 lg:pb-9">
        {langSwitch ? (
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">{children}</div>
            <div className="pt-[5px]"><LangSwitch /></div>
          </div>
        ) : children}
      </div>
    </header>
  );
}
