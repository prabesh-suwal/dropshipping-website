import { describe, expect, it } from "vitest";
import {
  VISIT_REFERENCE_PATTERN,
  generateVisitReference,
  isValidReference,
  isValidVisitReference,
  normalizeVisitReference,
} from "./reference";

describe("generateVisitReference", () => {
  it("matches the visit reference format with the UTC year", () => {
    const ref = generateVisitReference(new Date("2026-03-04T00:00:00Z"));
    expect(ref).toMatch(VISIT_REFERENCE_PATTERN);
    expect(ref.startsWith("VC-2026-")).toBe(true);
  });

  it("never emits visually ambiguous characters", () => {
    for (let i = 0; i < 400; i += 1) {
      expect(generateVisitReference().slice(8)).not.toMatch(/[ILOU]/);
    }
  });
});

describe("normalizeVisitReference", () => {
  it.each([
    ["vc-2026-k4r9tq", "VC-2026-K4R9TQ"],
    ["VC2026K4R9TQ", "VC-2026-K4R9TQ"],
    ["  vc 2026 k4r9tq  ", "VC-2026-K4R9TQ"],
  ])("turns %j into %s", (input, expected) => {
    expect(normalizeVisitReference(input)).toBe(expected);
  });
});

describe("isValidVisitReference", () => {
  it("accepts a well-formed reference in any casing", () => {
    expect(isValidVisitReference("vc-2026-k4r9tq")).toBe(true);
  });

  it.each(["", "VC-2026-K4R9T", "VC-26-K4R9TQ", "HC-2026-K4R9TQ", "VC-2026-K4R9TI"])(
    "rejects %j",
    (input) => expect(isValidVisitReference(input)).toBe(false),
  );

  it("is kept apart from sourcing references in both directions", () => {
    expect(isValidReference("VC-2026-K4R9TQ")).toBe(false);
    expect(isValidVisitReference("HC-2026-K4R9TQ")).toBe(false);
  });
});
