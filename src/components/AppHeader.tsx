"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Green top bar. On phones it slides away while scrolling down and comes back
 * on scroll up, so the slip gets the screen (Glide rule 9: give the page back).
 */
export function AppHeader({ children, sticky = true }: { children: React.ReactNode; sticky?: boolean }) {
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
      className={`sticky top-0 z-20 bg-pitch text-white transition-transform duration-300 ease-out ${
        hidden ? "-translate-y-full" : ""
      }`}
    >
      <div className="mx-auto max-w-md px-4 pt-[max(env(safe-area-inset-top),14px)]">{children}</div>
    </header>
  );
}
