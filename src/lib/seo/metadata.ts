import type { Metadata } from "next";
import { DEFAULT_TITLE, SITE_NAME } from "./config";
import type { SeoPage } from "./pages";

/**
 * Canonical, Open Graph and Twitter for one public page. A page that sets its
 * own `openGraph` replaces the layout's whole object, so this fills it in full.
 * The share image is named explicitly: a page-level `openGraph` replaces the
 * root `opengraph-image` file's tags. Paths are relative; `metadataBase` in the
 * root layout makes them absolute.
 */
export function pageMetadata(page: SeoPage): Metadata {
  const socialTitle = page.title ? `${page.title} · ${SITE_NAME}` : DEFAULT_TITLE;
  return {
    ...(page.title ? { title: page.title } : {}),
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      type: "website",
      url: page.path,
      siteName: SITE_NAME,
      title: socialTitle,
      description: page.description,
      locale: "en",
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: page.description,
      images: ["/twitter-image"],
    },
  };
}
