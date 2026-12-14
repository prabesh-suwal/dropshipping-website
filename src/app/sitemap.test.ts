import { describe, expect, it } from "vitest";
import { absoluteUrl } from "@/lib/seo/config";
import { PRIVATE_PATHS } from "@/lib/seo/private-paths";
import sitemap from "./sitemap";

describe("sitemap", () => {
  const urls = sitemap().map((entry) => entry.url);

  it("lists the four public pages with absolute URLs", () => {
    expect(urls).toEqual([
      absoluteUrl("/"),
      absoluteUrl("/how-it-works"),
      absoluteUrl("/china-visits"),
      absoluteUrl("/quote"),
    ]);
  });

  it("never lists a path robots.txt blocks, nor the enquiry form", () => {
    for (const url of urls) {
      const path = new URL(url).pathname;
      for (const blocked of PRIVATE_PATHS) {
        expect(path.startsWith(blocked)).toBe(false);
      }
      expect(path.startsWith("/china-visits/enquire")).toBe(false);
    }
  });
});
