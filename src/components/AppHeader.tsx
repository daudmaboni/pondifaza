import Link from "next/link";
import { cache } from "react";
import { currentUser, vipUntil } from "@/lib/auth";
import { getT } from "@/lib/lang";
import { HeaderShell } from "./HeaderShell";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

/**
 * Top bar for pages reached from inside a flow (sign up, log in, pay, how it works):
 * a back arrow and a title, with the SW | EN pill top-right.
 * The four main tabs use TabHeader instead, so they all look the same.
 */
export function AppHeader({ children, sticky = true, langSwitch = true }: { children: React.ReactNode; sticky?: boolean; langSwitch?: boolean }) {
  return (
    <HeaderShell sticky={sticky}>
      {langSwitch ? (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">{children}</div>
          <div className="pt-[5px]"><LangSwitch /></div>
        </div>
      ) : children}
    </HeaderShell>
  );
}

const headerUser = cache(async () => {
  const user = await currentUser();
  const vip = Boolean(await vipUntil(user));
  return user ? { firstName: user.name.split(" ")[0], vip } : null;
});

/**
 * One top bar for Today, VIP, Results and Account. On phones every tab gets the same
 * brand row (logo, SW | EN, Sign up or your name), then the page title in the same
 * place and size. On computers the brand row lives in DesktopNav, so it is hidden here.
 * `aside` sits to the right of the title (e.g. the Free | VIP switch); `children` goes
 * under the title on phones and to the right of it on computers (e.g. the day tabs).
 * `bare` drops SW | EN and Sign up / your name from the brand row — for Account, which
 * already has both on the page itself.
 */
export async function TabHeader({
  eyebrow,
  title,
  aside,
  children,
  bare = false,
}: {
  bare?: boolean;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const [t, user] = await Promise.all([getT(), headerUser()]);
  return (
    <HeaderShell>
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Link href="/" aria-label="PondiFaza" className="mr-auto"><Logo className="text-[clamp(21px,6.6vw,25px)]" /></Link>
        {!bare && <LangSwitch />}
        {bare ? null : user ? (
          <Link href="/akaunti" className={`press flex h-11 max-w-[30vw] flex-none items-center truncate rounded-full px-3 text-sm font-semibold whitespace-nowrap sm:px-4 ${user.vip ? "forest" : "soft-btn"}`}>
            {user.vip ? <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-gem" aria-hidden />VIP</span> : user.firstName}
          </Link>
        ) : (
          <Link href="/jisajili" className="press flex h-11 flex-none items-center rounded-full bg-accent px-4 text-sm font-semibold whitespace-nowrap text-on-accent">
            {t.common.signup}
          </Link>
        )}
      </div>
      <div className="pb-[18px] lg:flex lg:items-end lg:justify-between lg:gap-8 lg:pb-0">
        <div className="mt-5 flex items-end justify-between gap-3 lg:mt-0 lg:flex-1">
          <div className="min-w-0">
            {eyebrow && <p className="mb-0.5 text-[13px] text-on-field-2 lg:mb-1">{eyebrow}</p>}
            <h1 className="font-display text-[34px] leading-[1.05] lg:text-[44px] lg:leading-none">{title}</h1>
          </div>
          {aside && <div className="-my-1 flex-none self-center lg:my-0">{aside}</div>}
        </div>
        {children && <div className="mt-4 lg:mt-0 lg:w-[400px] lg:flex-none">{children}</div>}
      </div>
    </HeaderShell>
  );
}
