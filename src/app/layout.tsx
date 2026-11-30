import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PondiFaza · Mikeka ya leo", template: "%s · PondiFaza" },
  description:
    "Mikeka ya leo ya mpira wa miguu. Imewekwa kabla ya mechi, matokeo yote yanaonekana, hata iliyoliwa.",
  applicationName: "PondiFaza",
  appleWebApp: { capable: true, title: "PondiFaza", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0b4d2c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="sw">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
