import type { Metadata, Viewport } from "next";
import { LangProvider } from "@/components/LangProvider";
import { cookies } from "next/headers";
import { getLang, getT } from "@/lib/lang";
import { THEME_BAR, THEME_COOKIE, THEME_SCRIPT, isTheme } from "@/lib/theme";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: t.meta.siteTitle, template: "%s · PondiFaza" },
    description: t.meta.siteDescription,
    applicationName: "PondiFaza",
    appleWebApp: { capable: true, title: "PondiFaza", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_BAR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_BAR.dark },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  // A saved choice is rendered by the server; otherwise THEME_SCRIPT picks the
  // phone's setting before paint, which is why hydration warnings are muted here.
  return (
    <html lang={lang} data-theme={isTheme(saved) ? saved : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
