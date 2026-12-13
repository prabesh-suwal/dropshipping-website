import { describe, expect, it } from "vitest";
import {
  REFERENCE_PATTERN,
  generateReference,
  isValidReference,
  normalizeReference,
  referenceStatus,
} from "./reference";

describe("generateReference", () => {
  it("matches the public reference format", () => {
    expect(generateReference(new Date("2026-03-04T00:00:00Z"))).toMatch(REFERENCE_PATTERN);
  });

  it("uses the UTC year", () => {
    expect(generateReference(new Date("2026-01-01T00:00:00Z")).startsWith("HC-2026-")).toBe(true);
  });

  it("never emits visually ambiguous characters", () => {
    for (let i = 0; i < 400; i += 1) {
      expect(generateReference().slice(8)).not.toMatch(/[ILOU]/);
    }
  });

  it("does not produce sequential references", () => {
    const refs = new Set(Array.from({ length: 200 }, () => generateReference()));
    // 32^6 keyspace — 200 draws colliding would mean the suffix is not random.
    expect(refs.size).toBeGreaterThan(195);
  });
});

describe("normalizeReference", () => {
  it.each([
    ["hc-2026-k4r9tq", "HC-2026-K4R9TQ"],
    ["HC2026K4R9TQ", "HC-2026-K4R9TQ"],
    ["  hc 2026 k4r9tq  ", "HC-2026-K4R9TQ"],
    ["HC-2026-K4R9TQ", "HC-2026-K4R9TQ"],
  ])("turns %j into %s", (input, expected) => {
    expect(normalizeReference(input)).toBe(expected);
  });

  it("leaves unrecognisable input alone for the error message to use", () => {
    expect(normalizeReference("not-a-ref")).toBe("NOT-A-REF");
  });
});

describe("isValidReference", () => {
  it("accepts a well-formed reference in any casing", () => {
    expect(isValidReference("hc-2026-k4r9tq")).toBe(true);
  });

  it.each(["", "HC-2026-K4R9T", "HC-26-K4R9TQ", "XX-2026-K4R9TQ", "HC-2026-K4R9TI"])(
    "rejects %j",
    (input) => expect(isValidReference(input)).toBe(false),
  );
});

describe("referenceStatus", () => {
  it("is empty for blank input", () => {
    expect(referenceStatus("")).toBe("empty");
    expect(referenceStatus("   ")).toBe("empty");
  });

  it("is valid for a reference however it was typed", () => {
    expect(referenceStatus("HC-2026-K4R9TQ")).toBe("valid");
    expect(referenceStatus("hc2026k4r9tq")).toBe("valid");
    expect(referenceStatus(" hc 2026 k4r9tq ")).toBe("valid");
  });

  it("is partial while it could still become a reference", () => {
    for (const typing of ["H", "HC", "HC-20", "HC-2026", "HC-2026-K4R"]) {
      expect(referenceStatus(typing)).toBe("partial");
    }
  });

  it("is invalid once it cannot become a reference", () => {
    for (const bad of ["ABC", "HC-2026-K4R9TQX", "HC-2026-K4R9TO", "HC-2026-K4RO", "12345"]) {
      expect(referenceStatus(bad)).toBe("invalid");
    }
  });
});
