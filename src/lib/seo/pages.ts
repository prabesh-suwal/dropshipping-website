import { DEFAULT_DESCRIPTION } from "./config";

export interface SeoPage {
  path: string;
  /** Omitted on the home page, which uses the layout's default title. */
  title?: string;
  description: string;
}

/** The public, indexable pages. One entry feeds metadata, the sitemap and llms.txt. */
export const PAGES = {
  home: { path: "/", description: DEFAULT_DESCRIPTION },
  howItWorks: {
    path: "/how-it-works",
    title: "How it works",
    description:
      "What happens between sending us a product link and the goods arriving: sourcing, quotation, inspection, consolidation and freight.",
  },
  chinaVisits: {
    path: "/china-visits",
    title: "China visits",
    description:
      "Visiting China for business? Droppershub hosts you and manages everything on the ground.",
  },
  quote: {
    path: "/quote",
    title: "Request a quote",
    description:
      "Tell us what to source — a link, a photo, a video or a description — and we'll come back with an itemised quote.",
  },
} satisfies Record<string, SeoPage>;

export const SITEMAP_PAGES: readonly SeoPage[] = [
  PAGES.home,
  PAGES.howItWorks,
  PAGES.chinaVisits,
  PAGES.quote,
];
