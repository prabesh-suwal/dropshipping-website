import { expect, test } from "@playwright/test";

test("the hero globe canvas is created", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("canvas").first()).toBeAttached();
});

test.describe("the sea vs air race", () => {
  test("choosing a destination marks it pressed and re-runs the race to its numbers", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("#network").scrollIntoViewIfNeeded();
    const sydney = page.getByRole("button", { name: /Sydney/ });
    await sydney.click();
    await expect(sydney).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: /Rotterdam/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    // The counters climb to the slowest typical transit time for the lane.
    await expect(page.locator("#network")).toContainText("24 days", { timeout: 10_000 });
    await expect(page.locator("#network")).toContainText("8 days", { timeout: 10_000 });
  });

  test("show all reveals the remaining destinations and they can be chosen", async ({ page }) => {
    await page.goto("/");
    await page.locator("#network").scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: /Singapore/ })).toHaveCount(0);
    const toggle = page.getByRole("button", { name: /Show all \d+ destinations/ });
    await toggle.click();
    const singapore = page.getByRole("button", { name: /Singapore/ });
    await singapore.click();
    await expect(singapore).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#network")).toContainText("Singapore", { timeout: 5_000 });
    await expect(page.getByRole("button", { name: "Show fewer" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  test("the sea lane takes visibly longer than the air lane", async ({ page }) => {
    await page.goto("/");
    await page.locator("#network").scrollIntoViewIfNeeded();
    // Partway through the default lane (Rotterdam: air 8 days, sea 38 days) the
    // air counter has finished while the sea counter is still climbing.
    await expect(page.locator("#network")).toContainText("8 days", { timeout: 6_000 });
    await expect(page.locator("#network")).not.toContainText("38 days");
    await expect(page.locator("#network")).toContainText("38 days", { timeout: 10_000 });
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the race rests at the finish with every number shown", async ({ page }) => {
    await page.goto("/");
    const network = page.locator("#network");
    await network.scrollIntoViewIfNeeded();
    await expect(network).toContainText("38 days");
    await expect(network).toContainText("8 days");
    await expect(network.getByText("Los Angeles")).toBeVisible();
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

test.describe("reduced motion hydration", () => {
  test.use({ reducedMotion: "reduce" });

  // Regression: the server rendered full-motion markup and the client's first
  // render differed, so React discarded the page and logged a script-tag error.
  for (const path of ["/", "/china-visits", "/how-it-works"]) {
    test(`${path} hydrates cleanly and nothing is left hidden`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(800);
      expect(errors).toEqual([]);

      // Computed, not inline: the server writes `opacity:0` and a string
      // match on the attribute silently misses it. Every entrance-animated
      // element, including those far below the fold, must be fully visible.
      const hidden = await page.evaluate(() =>
        [...document.querySelectorAll("[data-reveal]")].filter(
          (el) => getComputedStyle(el).opacity !== "1",
        ).length,
      );
      expect(hidden).toBe(0);
    });
  }
});
