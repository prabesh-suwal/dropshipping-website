import { describe, expect, it } from "vitest";
import { shouldRender3D, type RenderCapability } from "./render-capability";

const good: RenderCapability = {
  webgl: true,
  reducedMotion: false,
  saveData: false,
  deviceMemoryGb: 8,
  cores: 8,
};

describe("shouldRender3D", () => {
  it("renders on a capable device", () => {
    expect(shouldRender3D(good)).toBe(true);
  });

  it("falls back without WebGL, with reduced motion, or with data saver", () => {
    expect(shouldRender3D({ ...good, webgl: false })).toBe(false);
    expect(shouldRender3D({ ...good, reducedMotion: true })).toBe(false);
    expect(shouldRender3D({ ...good, saveData: true })).toBe(false);
  });

  it("falls back on low memory or few cores", () => {
    expect(shouldRender3D({ ...good, deviceMemoryGb: 2 })).toBe(false);
    expect(shouldRender3D({ ...good, cores: 2 })).toBe(false);
  });

  it("gives unknown hardware the benefit of the doubt", () => {
    expect(shouldRender3D({ ...good, deviceMemoryGb: null, cores: null })).toBe(true);
  });
});
