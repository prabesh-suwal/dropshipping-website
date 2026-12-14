import { describe, expect, it } from "vitest";
import { SITE_URL, absoluteUrl, resolveSiteUrl } from "./config";

describe("resolveSiteUrl", () => {
  it("defaults to the production domain when unset or blank", () => {
    expect(resolveSiteUrl(undefined)).toBe("https://droppershub.com");
    expect(resolveSiteUrl("   ")).toBe("https://droppershub.com");
  });

  it("keeps only the origin, dropping slashes and paths", () => {
    expect(resolveSiteUrl("https://example.com/")).toBe("https://example.com");
    expect(resolveSiteUrl("https://example.com/some/path?x=1")).toBe("https://example.com");
    expect(resolveSiteUrl("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("fails loudly on a malformed or non-http value", () => {
    expect(() => resolveSiteUrl("droppershub.com")).toThrow(/SITE_URL/);
    expect(() => resolveSiteUrl("ftp://droppershub.com")).toThrow(/SITE_URL/);
  });
});

describe("absoluteUrl", () => {
  it("joins the site origin and a path", () => {
    expect(absoluteUrl("/how-it-works")).toBe(`${SITE_URL}/how-it-works`);
    expect(absoluteUrl("/")).toBe(`${SITE_URL}/`);
  });

  it("adds the leading slash when missing", () => {
    expect(absoluteUrl("quote")).toBe(`${SITE_URL}/quote`);
  });
});
