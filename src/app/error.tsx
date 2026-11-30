"use client";

import { RecoverOnError } from "@/components/RecoverOnError";

/** Any page that crashes (usually a tab left open across an update) reloads once on its own. */
export default function Error({ error }: { error: unknown }) {
  return <RecoverOnError error={error} />;
}
