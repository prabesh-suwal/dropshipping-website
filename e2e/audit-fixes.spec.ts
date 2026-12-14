import { expect, test } from "@playwright/test";

test.describe("404 page", () => {
  test("an unknown URL is a real 404 with a way back, not a dead end", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);

    await expect(page).toHaveTitle("Page not found · Droppershub");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("That page isn’t here.");
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    await page.getByRole("link", { name: "Back to the home page" }).click();
    await expect(page).toHaveURL("/");
  });

  test("lists the places people actually want", async ({ page }) => {
    await page.goto("/nope/nothing-here");
    const main = page.getByRole("main");
    for (const name of ["How it works", "Request a quote", "Track a request", "China visits"]) {
      await expect(main.getByRole("link", { name })).toBeVisible();
    }
  });
});

test.describe("/quote page structure", () => {
  test("has one h1, present in the server HTML, with the wizard step as an h2", async ({
    page,
    request,
  }) => {
    const html = await (await request.get("/quote")).text();
    expect(html).toMatch(/<h1[^>]*>Request a quote<\/h1>/);
    expect(html).toContain("What happens next.");

    await page.goto("/quote");
    await expect(page.getByRole("heading", { name: "Products", level: 2 })).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText("Request a quote");
  });

  test("the 'what happens next' section links to how it works", async ({ page }) => {
    await page.goto("/quote");
    const section = page.getByRole("region", { name: "What happens next." });
    await expect(section.getByRole("link", { name: "how it works" })).toHaveAttribute(
      "href",
      "/how-it-works",
    );
  });
});

test.describe("hidden file inputs have names", () => {
  test("the home page capture card", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByLabel("Add a photo or video of the product")).toBeAttached();
  });

  test("the quote wizard's attachment picker", async ({ page }) => {
    await page.goto("/quote");
    await expect(page.getByLabel("Add photos or videos")).toBeAttached();
  });
});

test.describe("security headers", () => {
  test("are sent on pages and on user-upload routes, and x-powered-by is gone", async ({
    request,
  }) => {
    for (const path of ["/", "/how-it-works", "/robots.txt", "/api/uploads/not-a-real-key"]) {
      const headers = (await request.get(path)).headers();
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["x-frame-options"], path).toBe("DENY");
      expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
      expect(headers["permissions-policy"], path).toContain("geolocation=()");
      expect(headers["strict-transport-security"], path).toBe("max-age=31536000");
      expect(headers["x-powered-by"], path).toBeUndefined();
    }
  });
});
