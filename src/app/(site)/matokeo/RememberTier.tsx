"use client";

import { useEffect } from "react";

/** Saves the Bure/VIP choice so Matokeo reopens on the same tab (Glide rule 5). */
export function RememberTier({ tier }: { tier: string }) {
  useEffect(() => {
    document.cookie = `pf_results_tier=${tier}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, [tier]);
  return null;
}
