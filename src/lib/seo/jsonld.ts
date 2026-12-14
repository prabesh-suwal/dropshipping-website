import type { FaqItem } from "@/content/faq";
import type { ProcessStage } from "@/content/process";
import { DEFAULT_DESCRIPTION, SITE_NAME, absoluteUrl } from "./config";
import { PAGES } from "./pages";

export type JsonLdObject = Record<string, unknown>;

const CONTEXT = "https://schema.org";
const orgId = () => absoluteUrl("/#organization");

export function organization(email?: string): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "Organization",
    "@id": orgId(),
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/logo.png"),
    description: DEFAULT_DESCRIPTION,
    ...(email ? { email } : {}),
  };
}

export function website(): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: SITE_NAME,
    url: absoluteUrl("/"),
    publisher: { "@id": orgId() },
  };
}

export function service(): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "Service",
    "@id": absoluteUrl("/#service"),
    name: "China sourcing, inspection and freight",
    serviceType: "Product sourcing, quality inspection and international freight",
    description: DEFAULT_DESCRIPTION,
    url: absoluteUrl("/"),
    provider: { "@id": orgId() },
    areaServed: "Worldwide",
  };
}

export function faqPage(items: readonly FaqItem[]): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function howTo(steps: readonly ProcessStage[]): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "HowTo",
    name: "How Droppershub sources from China and ships to your door",
    description: PAGES.howItWorks.description,
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.label,
      text: step.body,
    })),
  };
}

/** Every `<` is written as the six-character escape \u003c, so no string in the data can end the script element early. */
export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
