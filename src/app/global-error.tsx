"use client";

import { RecoverOnError } from "@/components/RecoverOnError";

/** Same as app/error.tsx, for crashes in the root layout itself. */
export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f4f4f2", color: "#111" }}>
        <title>PondiFaza</title>
        <RecoverOnError error={error} inline={false} />
      </body>
    </html>
  );
}
