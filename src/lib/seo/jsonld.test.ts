import { describe, expect, it } from "vitest";
import { FAQS } from "@/content/faq";
import { STAGES } from "@/content/process";
import { absoluteUrl } from "./config";
import { faqPage, howTo, organization, service, serializeJsonLd, website } from "./jsonld";

describe("organization", () => {
  it("identifies the business and links its logo", () => {
    const org = organization();
    expect(org["@context"]).toBe("https://schema.org");
    expect(org["@type"]).toBe("Organization");
    expect(org["@id"]).toBe(absoluteUrl("/#organization"));
    expect(org.name).toBe("Droppershub");
    expect(org.logo).toBe(absoluteUrl("/logo.png"));
  });

  it("includes an email only when one is configured", () => {
    expect(organization()).not.toHaveProperty("email");
    expect(organization("")).not.toHaveProperty("email");
    expect(organization("hello@example.com")).toHaveProperty("email", "hello@example.com");
  });

  it("never invents ratings, addresses or social profiles", () => {
    const org = organization("hello@example.com");
    for (const key of ["aggregateRating", "address", "sameAs", "telephone"]) {
      expect(org).not.toHaveProperty(key);
    }
  });
});

describe("website and service", () => {
  it("ties both to the organization by @id", () => {
    const orgId = absoluteUrl("/#organization");
    expect(website()["@type"]).toBe("WebSite");
    expect(website().publisher).toEqual({ "@id": orgId });
    expect(service()["@type"]).toBe("Service");
    expect(service().provider).toEqual({ "@id": orgId });
    expect(service().areaServed).toBe("Worldwide");
  });
});

describe("faqPage", () => {
  it("has one Question per FAQ item with the exact answer text", () => {
    const page = faqPage(FAQS);
    const entities = page.mainEntity as Array<{
      "@type": string;
      name: string;
      acceptedAnswer: { "@type": string; text: string };
    }>;
    expect(page["@type"]).toBe("FAQPage");
    expect(entities).toHaveLength(FAQS.length);
    entities.forEach((entity, i) => {
      expect(entity["@type"]).toBe("Question");
      expect(entity.name).toBe(FAQS[i].q);
      expect(entity.acceptedAnswer).toEqual({ "@type": "Answer", text: FAQS[i].a });
    });
  });
});

describe("howTo", () => {
  it("has one numbered step per process stage", () => {
    const doc = howTo(STAGES);
    const steps = doc.step as Array<{
      "@type": string;
      position: number;
      name: string;
      text: string;
    }>;
    expect(doc["@type"]).toBe("HowTo");
    expect(steps).toHaveLength(STAGES.length);
    steps.forEach((step, i) => {
      expect(step["@type"]).toBe("HowToStep");
      expect(step.position).toBe(i + 1);
      expect(step.name).toBe(STAGES[i].label);
      expect(step.text).toBe(STAGES[i].body);
    });
  });
});

describe("serializeJsonLd", () => {
  it("round-trips through JSON.parse", () => {
    const data = faqPage(FAQS);
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });

  it("can never close the surrounding script tag", () => {
    const out = serializeJsonLd({ text: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ text: "</script><script>alert(1)</script>" });
  });
});
