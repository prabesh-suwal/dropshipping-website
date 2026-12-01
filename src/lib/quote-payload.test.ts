import { describe, expect, it } from "vitest";
import { formatCents, toCents, toQuantity } from "./quote-payload";
import { submitRequestSchema } from "./validation/request";

describe("toCents", () => {
  it.each([
    ["12", 1200],
    ["12.5", 1250],
    ["12.99", 1299],
    ["1,299.50", 129950],
    ["$45.00", 4500],
    [" 8 ", 800],
    ["0", 0],
  ])("turns %j into %d cents", (input, expected) => {
    expect(toCents(input)).toBe(expected);
  });

  it("rounds rather than truncating a third decimal", () => {
    expect(toCents("1.005")).toBe(101);
  });

  it.each(["", "   ", "abc", "-5"])("returns undefined for %j", (input) => {
    expect(toCents(input)).toBeUndefined();
  });
});

describe("toQuantity", () => {
  it.each([
    ["1", 1],
    ["250", 250],
    ["1,000", 1000],
    ["12.9", 12],
  ])("turns %j into %d", (input, expected) => {
    expect(toQuantity(input)).toBe(expected);
  });

  it("returns 0 for a blank field so the schema reports 'at least 1'", () => {
    expect(toQuantity("")).toBe(0);
    const result = submitRequestSchema.safeParse({
      items: [{ title: "Tote bags", quantity: 0, attachments: [] }],
      destinationCountry: "US",
      contactName: "A",
      contactEmail: "a@example.com",
    });
    expect(result.success).toBe(false);
  });
});

describe("submitRequestSchema", () => {
  const valid = {
    items: [
      {
        sourceUrl: "https://detail.1688.com/offer/681234567890.html",
        quantity: 100,
        attachments: [],
      },
    ],
    destinationCountry: "US",
    shippingPreference: "SEA" as const,
    contactName: "Prabesh",
    contactEmail: "buyer@example.com",
  };

  it("accepts a minimal valid request", () => {
    expect(submitRequestSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts an item described only by a photo", () => {
    const result = submitRequestSchema.safeParse({
      ...valid,
      items: [
        {
          quantity: 10,
          attachments: [
            {
              kind: "PHOTO",
              storageKey: "a.jpg",
              originalName: "shelf.jpg",
              mimeType: "image/jpeg",
              sizeBytes: 1024,
            },
          ],
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("accepts an item described only in words", () => {
    const result = submitRequestSchema.safeParse({
      ...valid,
      items: [{ description: "Matte black ceramic mugs, 350ml", quantity: 500, attachments: [] }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects an item with nothing to go on", () => {
    const result = submitRequestSchema.safeParse({
      ...valid,
      items: [{ quantity: 10, attachments: [] }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a request with no items", () => {
    expect(submitRequestSchema.safeParse({ ...valid, items: [] }).success).toBe(false);
  });

  it("rejects a malformed email", () => {
    expect(
      submitRequestSchema.safeParse({ ...valid, contactEmail: "buyer@" }).success,
    ).toBe(false);
  });

  it("rejects a destination that is not a 2-letter code", () => {
    expect(
      submitRequestSchema.safeParse({ ...valid, destinationCountry: "USA" }).success,
    ).toBe(false);
  });

  it("defaults shipping preference to ADVISE", () => {
    const result = submitRequestSchema.safeParse({
      ...valid,
      shippingPreference: undefined,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.shippingPreference).toBe("ADVISE");
  });
});

describe("formatCents", () => {
  it.each([
    [110000, "$1,100.00"],
    [0, "$0.00"],
    [-6500, "-$65.00"],
  ])("formats %d as %s", (input, expected) => {
    expect(formatCents(input)).toBe(expected);
  });
});
