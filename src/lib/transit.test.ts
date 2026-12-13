import { describe, expect, it } from "vitest";
import { parseDayRange, raceSeconds } from "./transit";

describe("parseDayRange", () => {
  it("reads a range with an en dash or a hyphen", () => {
    expect(parseDayRange("30–38 days")).toEqual({ min: 30, max: 38 });
    expect(parseDayRange("5-8 days")).toEqual({ min: 5, max: 8 });
  });

  it("reads a single figure", () => {
    expect(parseDayRange("7 days")).toEqual({ min: 7, max: 7 });
  });

  it("returns null when there is no number", () => {
    expect(parseDayRange("soon")).toBeNull();
    expect(parseDayRange("")).toBeNull();
  });
});

describe("raceSeconds", () => {
  it("is never instant and grows with the days", () => {
    expect(raceSeconds(0)).toBeGreaterThan(1);
    expect(raceSeconds(38)).toBeGreaterThan(raceSeconds(8));
  });

  it("keeps the slowest lane watchable", () => {
    expect(raceSeconds(38)).toBeLessThan(8);
  });

  it("treats a negative figure as zero", () => {
    expect(raceSeconds(-5)).toBe(raceSeconds(0));
  });
});
