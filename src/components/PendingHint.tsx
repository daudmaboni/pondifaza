"use client";

import { useLinkStatus } from "next/link";

/**
 * Put inside a <Link>. While that link's page is still on its way, a thin bar
 * runs along the bottom of the button, so a tap is never answered by silence.
 * Always rendered and fixed in size, so nothing jumps (see Next's useLinkStatus).
 */
export function PendingHint() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className={`link-pending ${pending ? "is-pending" : ""}`} />;
}
