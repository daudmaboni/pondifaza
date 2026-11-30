import type { Metadata, Viewport } from "next";
import { LangProvider } from "@/components/LangProvider";
import { getLang, getT } from "@/lib/lang";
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
  themeColor: "#062716",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body className="min-h-dvh antialiased">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
