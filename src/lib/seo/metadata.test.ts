import { describe, expect, it } from "vitest";
import { DEFAULT_TITLE } from "./config";
import { pageMetadata } from "./metadata";
import { PAGES, SITEMAP_PAGES } from "./pages";

describe("pageMetadata", () => {
  it("sets canonical, Open Graph and Twitter from one page entry", () => {
    const m = pageMetadata(PAGES.howItWorks);
    expect(m.title).toBe("How it works");
    expect(m.description).toBe(PAGES.howItWorks.description);
    expect(m.alternates?.canonical).toBe("/how-it-works");
    expect(m.openGraph).toMatchObject({
      type: "website",
      url: "/how-it-works",
      siteName: "Droppershub",
      title: "How it works · Droppershub",
      description: PAGES.howItWorks.description,
    });
    expect(m.twitter).toMatchObject({
      card: "summary_large_image",
      title: "How it works · Droppershub",
    });
  });

  it("names the share image itself, because a page-level openGraph drops the root image", () => {
    const m = pageMetadata(PAGES.howItWorks);
    expect(m.openGraph).toMatchObject({
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    });
    expect(m.twitter).toMatchObject({ images: ["/twitter-image"] });
  });

  it("leaves the title to the layout default on the home page", () => {
    const m = pageMetadata(PAGES.home);
    expect(m.title).toBeUndefined();
    expect(m.alternates?.canonical).toBe("/");
    expect(m.openGraph).toMatchObject({ title: DEFAULT_TITLE });
  });
});

describe("page registry", () => {
  it("lists the four public pages for the sitemap, home first", () => {
    expect(SITEMAP_PAGES.map((p) => p.path)).toEqual([
      "/",
      "/how-it-works",
      "/china-visits",
      "/quote",
    ]);
  });
});
