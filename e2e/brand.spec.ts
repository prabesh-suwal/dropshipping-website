import { expect, test } from "@playwright/test";

// next/image serves these through /_next/image?url=%2Fbrand%2F..., so match on the encoded path.
const NAVY = 'header a[aria-label="Droppershub home"] img[src*="%2Fbrand%2Flogo.png"]';
const LIGHT = 'header a[aria-label="Droppershub home"] img[src*="%2Fbrand%2Flogo-light.png"]';

test("day mode shows the navy logo and hides the light one", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("droppershub.theme", "light"));
  await page.goto("/how-it-works");
  await expect(page.locator(NAVY)).toBeVisible();
  await expect(page.locator(LIGHT)).toBeHidden();
});

test("night mode shows the light logo and hides the navy one", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("droppershub.theme", "dark"));
  await page.goto("/how-it-works");
  await expect(page.locator(LIGHT)).toBeVisible();
  await expect(page.locator(NAVY)).toBeHidden();
});

test("the logo has its own proportions and links home", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("droppershub.theme", "light"));
  await page.goto("/how-it-works");
  const link = page.getByRole("link", { name: "Droppershub home" }).first();
  await expect(link).toHaveAttribute("href", "/");
  const box = await page.locator(NAVY).boundingBox();
  expect(box).not.toBeNull();
  // The artwork is about 5:1; a stretched or squashed logo would be well outside this.
  expect(box!.width / box!.height).toBeGreaterThan(4.5);
  expect(box!.width / box!.height).toBeLessThan(5.5);
});

test("the footer carries the logo too", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("droppershub.theme", "light"));
  await page.goto("/how-it-works");
  await expect(page.locator('footer a[aria-label="Droppershub home"] img[src*="%2Fbrand%2Flogo.png"]')).toBeVisible();
});
