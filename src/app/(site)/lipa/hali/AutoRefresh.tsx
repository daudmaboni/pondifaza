"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-checks the payment on the server every few seconds while it is pending. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
