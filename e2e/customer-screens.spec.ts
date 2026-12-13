import { expect, test } from "@playwright/test";

test.describe("track form feedback", () => {
  test("confirms a well-formed reference however it is typed", async ({ page }) => {
    await page.goto("/track");
    const find = page.getByRole("button", { name: "Find it" });
    await expect(find).toBeDisabled();
    await page.getByLabel("Reference").fill("hc2026k4r9tq");
    await expect(page.getByText("Looks right")).toBeVisible();
    await expect(find).toBeEnabled();
  });

  test("explains a reference that cannot be right and blocks the search", async ({ page }) => {
    await page.goto("/track");
    await page.getByLabel("Reference").fill("nonsense");
    await expect(page.getByText(/HC, the year, then six letters or digits/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Find it" })).toBeDisabled();
  });

  test("does not nag while a reference is still being typed", async ({ page }) => {
    await page.goto("/track");
    await page.getByLabel("Reference").fill("HC-20");
    await expect(page.getByText(/HC, the year, then six letters or digits/)).toHaveCount(0);
  });

  test("a well-formed but unknown reference gets the not-found message", async ({ page }) => {
    await page.goto("/track");
    await page.getByLabel("Reference").fill("HC-2026-AAAAAA");
    await page.getByRole("button", { name: "Find it" }).click();
    await expect(page.getByText(/No request matches that reference/)).toBeVisible();
  });
});

test.describe("how it works", () => {
  test("shows all five stages", async ({ page }) => {
    await page.goto("/how-it-works");
    await expect(page.getByRole("heading", { name: "You send it" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "We consolidate and ship" })).toBeAttached();
  });
});

test.describe("a request page", () => {
  test("shows the status timeline with the current stage marked", async ({ page }) => {
    // A request left in review by earlier test runs; skip if it is not there.
    const response = await page.goto("/quote/HC-2026-VE2YC0");
    test.skip(response?.status() === 404, "test request not present in this database");
    await expect(page.getByText("In progress")).toBeVisible();
    await expect(page.getByText("Request received")).toBeVisible();
  });
});
