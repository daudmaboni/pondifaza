import type { MetadataRoute } from "next";

// Installable from the browser (PWA) so customers get an app icon without the
// Play Store, which reviews betting-related apps strictly.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PondiFaza · Mikeka ya leo",
    short_name: "PondiFaza",
    description: "Mikeka ya mpira kila siku, matokeo yote wazi.",
    start_url: "/",
    display: "standalone",
    background_color: "#e9eeea",
    theme_color: "#0b4d2c",
    lang: "sw",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
