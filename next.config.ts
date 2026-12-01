import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Next 16 only serves qualities declared here. 62 is for the full-bleed
    // night photographs, which sit behind a scrim and lose nothing visible at
    // that setting — it is the LCP resource, so the saving is the one that
    // actually counts.
    qualities: [62, 75],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
