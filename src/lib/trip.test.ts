import { describe, expect, it } from "vitest";
import { ITINERARY, TRIP_STAGES, tripStage } from "./trip";

describe("tripStage", () => {
  it("maps progress onto four stages and clamps bad input", () => {
    expect([0, 0.24, 0.26, 0.5, 0.74, 0.76, 1].map(tripStage)).toEqual([0, 0, 1, 2, 2, 3, 3]);
    expect(tripStage(-4)).toBe(0);
    expect(tripStage(7)).toBe(3);
    expect(tripStage(Number.NaN)).toBe(0);
  });
});

describe("trip content", () => {
  it("has four stages with complete copy and a unique id each", () => {
    expect(TRIP_STAGES).toHaveLength(4);
    expect(new Set(TRIP_STAGES.map((s) => s.id)).size).toBe(4);
    for (const s of TRIP_STAGES) {
      expect(s.day && s.title && s.body).toBeTruthy();
    }
  });

  it("has an itinerary with a distinct day label per entry", () => {
    expect(ITINERARY.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ITINERARY.map((d) => d.day)).size).toBe(ITINERARY.length);
  });
});
