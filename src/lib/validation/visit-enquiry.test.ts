import { describe, expect, it } from "vitest";
import { MAX_GROUP_SIZE, visitEnquirySchema } from "./visit-enquiry";

const valid = {
  name: "Mei Tan",
  email: "mei@example.com",
  preferredDates: "Late April",
  groupSize: 2,
};

describe("visitEnquirySchema", () => {
  it("accepts the minimum a visitor must give", () => {
    const parsed = visitEnquirySchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it("trims text and treats blank optional fields as empty", () => {
    const parsed = visitEnquirySchema.parse({
      ...valid,
      name: "  Mei Tan ",
      company: "   ",
      notes: "",
    });
    expect(parsed.name).toBe("Mei Tan");
    expect(parsed.company).toBe("");
    expect(parsed.notes).toBe("");
  });

  it("coerces a group size typed into a text field", () => {
    expect(visitEnquirySchema.parse({ ...valid, groupSize: "3" }).groupSize).toBe(3);
  });

  it.each([0, -1, 1.5, MAX_GROUP_SIZE + 1, "", "abc"])("rejects group size %j", (groupSize) => {
    expect(visitEnquirySchema.safeParse({ ...valid, groupSize }).success).toBe(false);
  });

  it("accepts the largest allowed group", () => {
    expect(visitEnquirySchema.safeParse({ ...valid, groupSize: MAX_GROUP_SIZE }).success).toBe(true);
  });

  it.each([
    ["name", ""],
    ["name", "   "],
    ["email", "not-an-email"],
    ["email", ""],
    ["preferredDates", ""],
    ["preferredDates", "x".repeat(121)],
    ["notes", "x".repeat(4001)],
    ["company", "x".repeat(161)],
  ])("rejects %s = %j", (field, value) => {
    const parsed = visitEnquirySchema.safeParse({ ...valid, [field]: value });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues[0].path[0]).toBe(field);
  });

  it("lets the honeypot through validation so the route can decide", () => {
    expect(visitEnquirySchema.safeParse({ ...valid, website: "http://spam.example" }).success).toBe(
      true,
    );
  });
});
