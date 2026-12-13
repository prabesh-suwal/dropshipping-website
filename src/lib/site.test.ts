import { describe, expect, it } from "vitest";
import { mailtoHref } from "./site";

describe("mailtoHref", () => {
  it("builds an encoded mailto link", () => {
    expect(mailtoHref("hello@example.com", "China visit enquiry")).toBe(
      "mailto:hello@example.com?subject=China%20visit%20enquiry",
    );
  });

  it("returns null when no address is configured", () => {
    expect(mailtoHref("", "x")).toBeNull();
  });
});
