import { expect, test } from "@playwright/test";

/**
 * The one journey Phase 1 exists to serve: a buyer pastes a product link on
 * the homepage, works through the wizard, and ends up with a reference that
 * the tracking page can find.
 */

const PRODUCT_URL = "https://detail.1688.com/offer/681234567890.html";
const REFERENCE = /HC-\d{4}-[0-9A-Z]{6}/;

test("paste a link, file a request, then track it", async ({ page }) => {
  await page.goto("/");

  // --- The hero recognises the link -------------------------------
  await page.getByLabel("Product link").fill(PRODUCT_URL);

  const manifest = page.getByRole("complementary", { name: "Request manifest" });
  await expect(manifest).toContainText("Source recognised");
  await expect(manifest).toContainText("1688");
  await expect(manifest).toContainText("681234567890");

  await page.getByRole("button", { name: "Start this request" }).click();
  await expect(page).toHaveURL(/\/quote$/);

  // --- Step 1: products -------------------------------------------
  await expect(page.getByRole("heading", { name: "Products", level: 1 })).toBeVisible();
  // The name now lives in the product's optional details.
  await page.getByRole("button", { name: /Add details/ }).click();
  await page.getByLabel("What is it?").fill("Matte black ceramic mug, 350ml");
  await page.getByLabel("Quantity").fill("500");
  await page.getByRole("button", { name: "Continue" }).click();

  // --- Step 2: destination ----------------------------------------
  await expect(page.getByRole("heading", { name: "Destination", level: 1 })).toBeVisible();

  // Continuing without a country must be blocked and must say why.
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Choose a destination country")).toBeVisible();

  await page.getByLabel("Destination country").selectOption("NP");
  await page.getByRole("button", { name: "Continue" }).click();

  // --- Step 3: contact --------------------------------------------
  await expect(page.getByRole("heading", { name: "Contact", level: 1 })).toBeVisible();

  // A malformed email must not get through.
  await page.getByLabel("Your name").fill("Test Buyer");
  await page.getByLabel("Email").fill("buyer@");
  await page.getByRole("button", { name: "Send this request" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();

  await page.getByLabel("Email").fill("buyer@example.com");
  await page.getByRole("button", { name: "Send this request" }).click();

  // --- Confirmation ------------------------------------------------
  await expect(page).toHaveURL(/\/quote\/HC-/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "We've got it." })).toBeVisible();

  const reference = (await page.getByText(REFERENCE).first().innerText()).trim();
  expect(reference).toMatch(REFERENCE);

  // Scoped to the line-item card: the product name also appears in the
  // summary rail during the navigation transition.
  await expect(
    page.getByRole("article").getByText("Matte black ceramic mug, 350ml"),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where it is" })).toBeVisible();

  // --- Tracking finds it -------------------------------------------
  await page.goto("/track");
  await page.getByLabel("Reference").fill(reference.toLowerCase());
  await page.getByRole("button", { name: "Find it" }).click();

  await expect(page).toHaveURL(new RegExp(`/quote/${reference}$`));
  await expect(page.getByText(reference)).toBeVisible();
});

test("tracking rejects an unknown reference without leaking anything", async ({ page }) => {
  await page.goto("/track");
  await page.getByLabel("Reference").fill("HC-2026-ZZZZZZ");
  await page.getByRole("button", { name: "Find it" }).click();

  await expect(page.getByText("No request matches that reference")).toBeVisible();
});

test("the admin console is closed to anonymous visitors", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Operations console" })).toBeVisible();
});
