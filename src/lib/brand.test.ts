import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { BRAND } from "./brand";

const size = async (file: string) => {
  const { width, height } = await sharp(path.join(process.cwd(), file)).metadata();
  return { width, height };
};

describe("brand assets", () => {
  it("brand.ts matches the files it describes, in both colourings", async () => {
    expect(await size("public/brand/logo.png")).toEqual(BRAND.lockup);
    expect(await size("public/brand/logo-light.png")).toEqual(BRAND.lockup);
    expect(await size("public/brand/mark.png")).toEqual(BRAND.mark);
    expect(await size("public/brand/mark-light.png")).toEqual(BRAND.mark);
  });

  it("has the square tiles that search engines and devices expect", async () => {
    expect(await size("public/logo.png")).toEqual({ width: 512, height: 512 });
    expect(await size("src/app/icon.png")).toEqual({ width: 192, height: 192 });
    expect(await size("src/app/apple-icon.png")).toEqual({ width: 180, height: 180 });
  });

  it("keeps the logo transparent so it sits on any surface", async () => {
    const { hasAlpha } = await sharp(path.join(process.cwd(), "public/brand/logo.png")).metadata();
    expect(hasAlpha).toBe(true);
  });
});
