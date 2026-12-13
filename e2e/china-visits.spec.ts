import { expect, test } from "@playwright/test";

test("the page tells the whole story", async ({ page }) => {
  await page.goto("/china-visits");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Visit China");
  await expect(page.getByRole("heading", { name: /You bring the questions/ })).toBeAttached();
  await expect(page.getByRole("heading", { name: /Five days/ })).toBeAttached();
});

test("the trip pins and advances with motion allowed", async ({ page }) => {
  await page.goto("/china-visits");
  await expect(page.getByRole("list", { name: "Trip progress" })).toBeAttached();
  const track = page.locator("section:has(#trip-heading) > div").first();
  expect(await track.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(2000);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows all four stages as a plain list", async ({ page }) => {
    await page.goto("/china-visits");
    await expect(page.getByRole("heading", { name: "We meet you at the airport" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Check it before you commit" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Trip progress" })).toHaveCount(0);
  });
});
