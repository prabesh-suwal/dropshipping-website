import { expect, test } from "@playwright/test";

test.describe("with motion and WebGL", () => {
  test("the hero canvas is created and the journey pins", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("canvas").first()).toBeAttached();

    // The static schematic renders first; the pinned scene replaces it once the
    // device is known to be capable.
    await expect(page.getByRole("button", { name: "Rotterdam" })).toBeAttached();
    await page.locator("#network").scrollIntoViewIfNeeded();
    // The pinned track is much taller than the viewport.
    const height = await page
      .locator("#network > div")
      .first()
      .evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeGreaterThan(2000);
    await expect(page.getByRole("button", { name: "Rotterdam" })).toBeVisible();
  });

  test("choosing a destination marks it pressed", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Sydney" })).toBeAttached();
    await page.locator("#network").scrollIntoViewIfNeeded();
    const sydney = page.getByRole("button", { name: "Sydney" });
    await sydney.click();
    await expect(sydney).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the static schematic and never pins", async ({ page }) => {
    await page.goto("/");
    const network = page.locator("#network");
    await network.scrollIntoViewIfNeeded();
    await expect(network.getByText("Rotterdam").first()).toBeVisible();
    const height = await network.evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(1400);
  });
});

test("both paths are on the first screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /Start this request/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Plan a China visit/ }).first()).toBeVisible();
});

test("the China visits page loads and says what to do", async ({ page }) => {
  await page.goto("/china-visits");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Visit China");
});
