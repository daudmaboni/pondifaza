"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Light top bar on the page itself (frosted when content scrolls under it). On phones it slides away while scrolling down and comes back
 * on scroll up, so the slip gets the screen (Glide rule 9: give the page back).
 */
export function HeaderShell({ children, sticky = true }: { children: React.ReactNode; sticky?: boolean }) {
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
      className={`glass-forest sticky top-0 z-20 text-ink transition-transform duration-300 ease-out lg:static forest-flat-lg ${
        hidden ? "-translate-y-full lg:translate-y-0" : ""
      }`}
    >
      <div className="mx-auto max-w-3xl px-3 pt-[max(env(safe-area-inset-top),16px)] lg:max-w-6xl lg:px-5 lg:pt-10 lg:pb-2">
        {children}
      </div>
    </header>
  );
}
