import { describe, expect, it } from "vitest";
import { DURATION, EASE_OUT, STAGGER, canSmoothScroll } from "./motion";

describe("motion tokens", () => {
  it("keeps interface feedback under the 400 ms budget", () => {
    expect(DURATION.fast).toBeLessThan(0.4);
    expect(DURATION.base).toBeLessThanOrEqual(0.4);
  });

  it("orders the durations fast < base < slow", () => {
    expect(DURATION.fast).toBeLessThan(DURATION.base);
    expect(DURATION.base).toBeLessThan(DURATION.slow);
  });

  it("uses a four-point easing curve and a small stagger", () => {
    expect(EASE_OUT).toHaveLength(4);
    expect(STAGGER).toBeGreaterThan(0);
    expect(STAGGER).toBeLessThanOrEqual(0.12);
  });
});

describe("canSmoothScroll", () => {
  it("allows it only for a fine pointer without reduced motion", () => {
    expect(canSmoothScroll({ reducedMotion: false, finePointer: true })).toBe(true);
  });

  it("refuses when the visitor prefers reduced motion", () => {
    expect(canSmoothScroll({ reducedMotion: true, finePointer: true })).toBe(false);
  });

  it("refuses on touch devices, which have their own momentum", () => {
    expect(canSmoothScroll({ reducedMotion: false, finePointer: false })).toBe(false);
  });
});
