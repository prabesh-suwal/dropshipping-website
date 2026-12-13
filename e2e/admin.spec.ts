import { expect, test } from "@playwright/test";

const PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test("the login page can be switched between day and night", async ({ page }) => {
  await page.goto("/admin/login");
  const html = page.locator("html");
  const before = await html.getAttribute("data-theme");
  await page.getByRole("button", { name: /Switch to (day|night) mode/ }).click();
  await expect(html).not.toHaveAttribute("data-theme", before ?? "");
});

test.describe("signed-in inbox", () => {
  test.skip(!PASSWORD, "set E2E_ADMIN_PASSWORD to run the signed-in admin tests");

  test.beforeEach(async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Password").fill(PASSWORD!);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("filters by status and keeps the filter in the URL", async ({ page }) => {
    await page.getByRole("link", { name: /^Approved/ }).click();
    await expect(page).toHaveURL(/status=APPROVED/);
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    for (const text of await rows.locator("td:nth-child(7)").allTextContents()) {
      expect(text.trim()).toBe("APPROVED");
    }
  });

  test("searches by reference however it is typed, then clears", async ({ page }) => {
    await page.getByLabel("Search requests").fill("hc2026ve2yc0");
    await expect(page).toHaveURL(/q=hc2026ve2yc0/);
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "HC-2026-VE2YC0" })).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("finds a reference from its first few characters, hyphens or not", async ({ page }) => {
    await page.getByLabel("Search requests").fill("hc2026ve2");
    await expect(page.getByRole("link", { name: "HC-2026-VE2YC0" })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(1);
  });

  test("says so when nothing matches, and clearing restores the list", async ({ page }) => {
    await page.getByLabel("Search requests").fill("zzzz-no-such-customer");
    await expect(page.getByText("No requests match.")).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page.getByLabel("Search requests")).toHaveValue("");
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });

  test("the theme toggle works in the console", async ({ page }) => {
    const html = page.locator("html");
    const before = await html.getAttribute("data-theme");
    await page.getByRole("button", { name: /Switch to (day|night) mode/ }).click();
    await expect(html).not.toHaveAttribute("data-theme", before ?? "");
  });
});
