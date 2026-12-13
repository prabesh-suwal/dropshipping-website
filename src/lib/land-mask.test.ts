import { describe, expect, it } from "vitest";
import { isLand } from "./land-mask";

describe("isLand", () => {
  // 1.5 degree cells: thin coastal strips (Rotterdam) can land in a water
  // cell, so the checks use places that are comfortably on land.
  it("finds the cities we ship from and to on land", () => {
    expect(isLand(23.13, 113.26)).toBe(true); // Guangzhou
    expect(isLand(48.86, 2.35)).toBe(true); // Paris, for Europe
    expect(isLand(40.67, -74.04)).toBe(true); // New York
    expect(isLand(27.72, 85.32)).toBe(true); // Kathmandu
    expect(isLand(-33.87, 151.21)).toBe(true); // Sydney
  });

  it("finds open ocean as water", () => {
    expect(isLand(0, -140)).toBe(false); // mid-Pacific
    expect(isLand(-30, -15)).toBe(false); // south Atlantic
    expect(isLand(-20, 80)).toBe(false); // Indian Ocean
  });

  it("finds big interiors and the poles", () => {
    expect(isLand(25, 15)).toBe(true); // Sahara
    expect(isLand(-82, 0)).toBe(true); // Antarctica
  });

  it("wraps longitude and clamps latitude", () => {
    expect(isLand(23.13, 113.26 + 360)).toBe(true);
    expect(isLand(90, 0)).toBe(false); // Arctic Ocean
  });
});
