/** Shared bits so every admin page matches the customer pages. */

/** Page title in the same size and weight as the customer TabHeader. */
export function AdminTitle({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-1 px-0.5">
      {eyebrow && <p className="mb-0.5 text-[13px] text-on-field-2">{eyebrow}</p>}
      <h1 className="font-display text-[34px] leading-[1.05]">{title}</h1>
      {children && <p className="mt-1.5 text-sm text-ink-2">{children}</p>}
    </div>
  );
}

/** Text field, same as the sign-in and pay forms. */
export const inputCls =
  "h-12 w-full rounded-xl border-[1.5px] border-line-strong bg-card px-4 text-[15px] font-semibold outline-pitch placeholder:font-normal placeholder:text-muted";

/** Cream "needs attention" chip, like the Popular / Best value tags. */
export const tagCls = "rounded-full bg-tag px-2.5 py-0.5 text-xs font-semibold text-tag-ink";
