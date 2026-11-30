import type { NextConfig } from "next";

// Cache Components is off on purpose: almost every PondiFaza page depends on
// who is logged in (VIP or not) and on live results, so we render per request
// and keep caching explicit (see src/lib/football.ts for the fixture cache).
const nextConfig: NextConfig = {
  poweredByHeader: false,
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
