import type { NextConfig } from "next";

// Cache Components is off on purpose: almost every PondiFaza page depends on
// who is logged in (VIP or not) and on live results, so we render per request
// and keep caching explicit (see src/lib/football.ts for the fixture cache).
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Tab switches should feel instant. The tab links prefetch their whole page
  // (prefetch={true} in BottomNav/DesktopNav), and the browser keeps pages it
  // has already shown, so going back to a tab does not flash the skeleton.
  // Kept short so tips and results never go stale: 30s for pages you visited,
  // 60s for prefetched tabs. Logging in/out, paying and switching language
  // still refresh everything straight away.
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 60,
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        // Loaders run right to left: Tailwind first, then the layer remover,
        // which keeps the site styled on older phones (see the loader file).
        loaders: ["./scripts/unlayer-css-loader.cjs", "@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
