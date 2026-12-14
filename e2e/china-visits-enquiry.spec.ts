import { randomInt } from "node:crypto";
import { expect, test as base, type Page } from "@playwright/test";

const PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const VISIT_REF = /VC-\d{4}-[0-9A-Z]{6}/;

// The submit route rate-limits per client address. Each test gets its own
// address, so repeated runs against one dev server never trip each other.
const clientIp = () => `203.0.113.${randomInt(1, 255)}`;

const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": clientIp() });
  },
});

async function fillAndSend(page: Page, details: { name: string; notes?: string }) {
  await page.goto("/china-visits/enquire");
  await page.getByLabel("Your name").fill(details.name);
  await page.getByLabel("Email").fill("mei@example.com");
  await page.getByLabel("Company").fill("Tan Trading");
  await page.getByLabel("Preferred dates or month").fill("Late April");
  await page.getByLabel("Group size").fill("3");
  if (details.notes) await page.getByLabel("Notes").fill(details.notes);
  await page.getByRole("button", { name: "Send enquiry" }).click();
}

test("both enquiry buttons open the on-site form, not a mail client", async ({ page }) => {
  await page.goto("/china-visits");
  const buttons = page.getByRole("link", { name: "Enquire about a visit" });
  await expect(buttons).toHaveCount(2);
  for (const href of await buttons.evaluateAll((els) => els.map((el) => el.getAttribute("href")))) {
    expect(href).toBe("/china-visits/enquire");
  }
  await buttons.first().click();
  await expect(page).toHaveURL(/\/china-visits\/enquire$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tell us when you are coming");
});

test("an empty form says what is missing and moves focus to the first problem", async ({ page }) => {
  await page.goto("/china-visits/enquire");
  await page.getByLabel("Group size").fill("");
  await page.getByRole("button", { name: "Send enquiry" }).click();

  await expect(page.getByText("Tell us who to reply to")).toBeVisible();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByText("Tell us roughly when you would come")).toBeVisible();
  await expect(page.getByLabel("Your name")).toBeFocused();
  await expect(page).toHaveURL(/\/china-visits\/enquire$/);
});

test("rejects a group that is too large before sending", async ({ page }) => {
  await page.goto("/china-visits/enquire");
  await page.getByLabel("Group size").fill("500");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText(/For groups over 50/)).toBeVisible();
});

test("a valid enquiry is saved and confirmed with a reference", async ({ page }) => {
  await fillAndSend(page, { name: "Mei Tan", notes: "Interested in ceramics factories." });

  await expect(page).toHaveURL(new RegExp(`/china-visits/enquire/${VISIT_REF.source}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you, Mei.");
  const ref = page.url().match(VISIT_REF)![0];
  await expect(page.getByText(ref, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy" })).toBeVisible();
  await expect(page.getByText("Late April")).toBeVisible();
  await expect(page.getByText("3 people")).toBeVisible();
  // The email is the visitor's, not the screen's: it is never echoed back.
  await expect(page.getByText("mei@example.com")).toHaveCount(0);

  // The reference is a working link: reloading finds the same enquiry.
  await page.reload();
  await expect(page.getByText(ref, { exact: true })).toBeVisible();
});

test("an unknown or malformed reference is a 404", async ({ page }) => {
  for (const ref of ["VC-2026-ZZZZZZ", "HC-2026-ZZZZZZ", "nonsense"]) {
    const response = await page.goto(`/china-visits/enquire/${ref}`);
    expect(response?.status()).toBe(404);
  }
});

test("a bot that fills the hidden field gets a success and nothing is saved", async ({ page, request }) => {
  const response = await request.post("/api/visit-enquiries", {
    data: {
      name: "Bot",
      email: "bot@example.com",
      preferredDates: "Now",
      groupSize: 1,
      website: "http://spam.example",
    },
  });
  expect(response.status()).toBe(201);
  const { ref } = await response.json();
  expect(ref).toMatch(VISIT_REF);

  const confirmation = await page.goto(`/china-visits/enquire/${ref}`);
  expect(confirmation?.status()).toBe(404);
});

test("the hidden field is not reachable for a person", async ({ page }) => {
  await page.goto("/china-visits/enquire");
  const honeypot = page.locator('input[name="website"]');
  await expect(honeypot).toHaveAttribute("tabindex", "-1");
  await expect(honeypot.locator("xpath=ancestor::div[@aria-hidden='true']")).toHaveCount(1);
});

test("the server rejects bad data and limits a client that sends too many", async ({ request }) => {
  const bad = await request.post("/api/visit-enquiries", { data: { name: "", email: "x" } });
  expect(bad.status()).toBe(422);

  const good = { name: "Rate Test", email: "rate@example.com", preferredDates: "May", groupSize: 1 };
  // The 422 above counted toward the limit too: four more fit, the sixth is refused.
  for (let i = 0; i < 4; i += 1) {
    expect((await request.post("/api/visit-enquiries", { data: good })).status()).toBe(201);
  }
  const limited = await request.post("/api/visit-enquiries", { data: good });
  expect(limited.status()).toBe(429);
  expect(Number(limited.headers()["retry-after"])).toBeGreaterThan(0);
});

test("the form surfaces a refusal from the server", async ({ page }) => {
  await page.route("**/api/visit-enquiries", (route) =>
    route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ error: "That's a lot of enquiries in an hour. Please try again a little later." }),
    }),
  );
  await fillAndSend(page, { name: "Mei Tan" });
  await expect(page.getByText(/a lot of enquiries/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Send enquiry" })).toBeEnabled();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the confirmation is fully shown with no entrance animation left to wait for", async ({ page }) => {
    await fillAndSend(page, { name: "Mei Tan" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you, Mei.");
    const reference = page.locator(".rise-in").first();
    await expect(reference).toBeVisible();
    expect(await reference.evaluate((el) => getComputedStyle(el).animationDelay)).toBe("0s");
  });
});

test.describe("admin", () => {
  test.skip(!PASSWORD, "set E2E_ADMIN_PASSWORD to run the signed-in admin tests");

  test("signed out, the visit pages send you to the login", async ({ page }) => {
    await page.goto("/admin/visits");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin/visits/VC-2026-ZZZZZZ");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("the owner sees a new enquiry, reads it and moves it along", async ({ page }) => {
    await fillAndSend(page, { name: "Admin Flow", notes: "Please arrange a factory tour." });
    await expect(page).toHaveURL(VISIT_REF);
    const ref = page.url().match(VISIT_REF)![0];

    await page.goto("/admin/login");
    await page.getByLabel("Password").fill(PASSWORD!);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Visits" }).click();
    await expect(page).toHaveURL(/\/admin\/visits$/);
    await expect(page.getByRole("heading", { name: "Visit enquiries" })).toBeVisible();

    // Search by reference, typed the way a person types it.
    await page.getByLabel("Search visit enquiries").fill(ref.toLowerCase().replaceAll("-", ""));
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr")).toContainText("Admin Flow");
    await expect(page.locator("tbody tr")).toContainText("NEW");

    await page.getByRole("link", { name: ref }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(ref);
    await expect(page.getByText("Please arrange a factory tour.")).toBeVisible();
    await expect(page.getByRole("link", { name: "mei@example.com" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Reply by email" })).toHaveAttribute("href", /^mailto:mei@example\.com/);

    await page.getByRole("button", { name: "Mark as contacted" }).click();
    await expect(page.getByRole("button", { name: "Mark as confirmed" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark as contacted" })).toHaveCount(0);
    await expect(page.locator("main").getByText("CONTACTED", { exact: true }).first()).toBeVisible();
  });
});
