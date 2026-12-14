import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/config";

/** Per-customer or operational routes. Each also sets `noindex` in its own metadata. */
export const PRIVATE_PATHS = ["/admin", "/api/", "/quote/", "/track", "/china-visits/enquire/"];

/** Answer-engine and AI-search crawlers, named so the intent is explicit. */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
