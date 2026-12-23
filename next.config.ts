import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // The badge sits on top of the tab bar and buttons. Errors still show.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  headers: async () => [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] }],
  // Every screen reads sample data in the browser, so the server can't check its navigation.
  // Remove when the database replaces src/lib/demo.
  experimental: { instantInsights: { validationLevel: "manual-warning" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
