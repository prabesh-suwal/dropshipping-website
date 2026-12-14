import { FAQS } from "@/content/faq";
import { STAGES } from "@/content/process";
import { MARKETPLACE_LABELS } from "@/lib/sourcing/parse-link";
import { DEFAULT_DESCRIPTION, SITE_NAME, absoluteUrl } from "./config";
import { PAGES, type SeoPage } from "./pages";

const OVERVIEW = `${SITE_NAME} is a China sourcing service. A buyer sends a product link, photo, video or description. The team in Guangzhou identifies the manufacturer, negotiates, inspects the goods at its warehouse, consolidates orders and ships worldwide, all under one itemised quote.`;

function link(page: SeoPage): string {
  return `- [${page.title ?? SITE_NAME}](${absoluteUrl(page.path)}): ${page.description}`;
}

/** The short index, in the llms.txt format: H1, summary, then link lists. */
export function llmsTxt(): string {
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${DEFAULT_DESCRIPTION}`,
    "",
    OVERVIEW,
    "",
    "## Pages",
    "",
    link(PAGES.howItWorks),
    link(PAGES.quote),
    link(PAGES.chinaVisits),
    "",
    "## Optional",
    "",
    `- [Full text for language models](${absoluteUrl("/llms-full.txt")}): the process, supported marketplaces and frequently asked questions in one file`,
    "",
  ].join("\n");
}

/**
 * Everything a model needs to answer questions about the service, generated
 * from the same arrays the pages render. China visits is deliberately absent:
 * that copy is draft until the owner reviews it.
 */
export function llmsFullTxt(): string {
  const marketplaces = Object.entries(MARKETPLACE_LABELS)
    .filter(([key]) => key !== "other")
    .map(([, label]) => `- ${label}`);

  return [
    `# ${SITE_NAME}`,
    "",
    `> ${DEFAULT_DESCRIPTION}`,
    "",
    OVERVIEW,
    "",
    "## How it works",
    "",
    ...STAGES.flatMap((stage, index) => [`### ${index + 1}. ${stage.label}`, "", stage.body, ""]),
    "## Supported marketplaces",
    "",
    "Paste a product link from any of these, or send a photo, video or description.",
    "",
    ...marketplaces,
    "",
    "## Frequently asked questions",
    "",
    ...FAQS.flatMap((item) => [`### ${item.q}`, "", item.a, ""]),
    "## Pages",
    "",
    link(PAGES.howItWorks),
    link(PAGES.quote),
    "",
  ].join("\n");
}
