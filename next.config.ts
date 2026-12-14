import type { NextConfig } from "next";

// Sent on every response. No Content-Security-Policy yet: the theme bootstrap
// and the JSON-LD blocks are inline scripts, so a CSP needs nonces first.
const SECURITY_HEADERS = [
  // Stops a browser guessing a type for user uploads served from /api/uploads.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Nothing on this site is meant to be shown inside someone else's frame.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(), geolocation=(), payment=()" },
  // One year, this host only: no includeSubDomains, no preload, so a subdomain
  // without HTTPS can never be locked out by this header. Browsers ignore it over HTTP.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  images: {
    // Next 16 only serves qualities declared here. 62 is for the full-bleed
    // night photographs, which sit behind a scrim and lose nothing visible at
    // that setting — it is the LCP resource, so the saving is the one that
    // actually counts.
    qualities: [62, 75],
  },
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
