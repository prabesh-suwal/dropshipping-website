import { describe, expect, it } from "vitest";
import { FAQS } from "@/content/faq";
import { STAGES } from "@/content/process";
import { MARKETPLACE_LABELS } from "@/lib/sourcing/parse-link";
import { absoluteUrl } from "./config";
import { llmsFullTxt, llmsTxt } from "./llms";

describe("llmsTxt", () => {
  const text = llmsTxt();

  it("follows the llms.txt shape: H1, blockquote summary, H2 link list", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe("# Droppershub");
    expect(lines.some((l) => l.startsWith("> "))).toBe(true);
    expect(lines).toContain("## Pages");
  });

  it("links the public pages with absolute URLs", () => {
    expect(text).toContain(`(${absoluteUrl("/how-it-works")})`);
    expect(text).toContain(`(${absoluteUrl("/quote")})`);
    expect(text).toContain(`(${absoluteUrl("/china-visits")})`);
    expect(text).toContain(`(${absoluteUrl("/llms-full.txt")})`);
  });
});

describe("llmsFullTxt", () => {
  const text = llmsFullTxt();

  it("contains every FAQ question and answer", () => {
    for (const { q, a } of FAQS) {
      expect(text).toContain(q);
      expect(text).toContain(a);
    }
  });

  it("contains every process stage", () => {
    for (const { label, body } of STAGES) {
      expect(text).toContain(label);
      expect(text).toContain(body);
    }
  });

  it("names every supported marketplace except the catch-all", () => {
    for (const [key, label] of Object.entries(MARKETPLACE_LABELS)) {
      if (key === "other") continue;
      expect(text).toContain(label);
    }
  });

  it("leaves out the China visits copy until the owner has reviewed it", () => {
    expect(text).not.toContain("china-visits");
    expect(text.toLowerCase()).not.toContain("china visit");
  });
});
