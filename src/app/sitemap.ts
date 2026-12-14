import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/config";
import { SITEMAP_PAGES } from "@/lib/seo/pages";

// No lastModified: pages have no real modification date, and a fake "now" teaches crawlers to ignore the field.
export default function sitemap(): MetadataRoute.Sitemap {
  return SITEMAP_PAGES.map((page) => ({ url: absoluteUrl(page.path) }));
}
