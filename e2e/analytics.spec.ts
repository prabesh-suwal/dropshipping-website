import { expect, test } from "@playwright/test";

test.describe("Clarity", () => {
  test("is never loaded outside the production host, so local runs add no data", async ({ page }) => {
    const toClarity: string[] = [];
    // Belt and braces: even if a bug let it through, nothing leaves this machine.
    await page.route(/clarity\.ms/, (route) => {
      toClarity.push(route.request().url());
      return route.abort();
    });

    for (const path of ["/", "/quote", "/how-it-works"]) {
      await page.goto(path);
      await page.waitForTimeout(800);
    }
    expect(toClarity).toEqual([]);
    await expect(page.locator("#clarity-script")).toHaveCount(0);
  });

  test("the forms are masked, because the summary echoes what people typed", async ({ page }) => {
    await page.goto("/quote");
    await expect(page.locator('[data-clarity-mask="true"]').first()).toBeAttached();
    await expect(
      page.locator('[data-clarity-mask="true"]').getByRole("heading", { name: "Products", level: 2 }),
    ).toBeAttached();

    await page.goto("/china-visits/enquire");
    await expect(page.locator('form[data-clarity-mask="true"]')).toBeAttached();
  });

  test("pages that show a customer's own data are masked", async ({ page }) => {
    await page.goto("/track");
    await expect(page.locator('main[data-clarity-mask="true"]')).toBeAttached();

    await page.goto("/admin/login");
    await expect(page.locator('main[data-clarity-mask="true"]')).toBeAttached();
  });
});
