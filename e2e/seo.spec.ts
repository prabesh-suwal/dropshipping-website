import { expect, test, type Page } from "@playwright/test";

const PUBLIC_PAGES = ["/", "/how-it-works", "/china-visits", "/quote"];
const PRIVATE_PAGES = ["/track", "/admin/login", "/china-visits/enquire"];

async function jsonLdTypes(page: Page): Promise<string[]> {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.map((raw) => JSON.parse(raw)["@type"]);
}

for (const path of PUBLIC_PAGES) {
  test(`${path} has a canonical, social tags and parseable JSON-LD`, async ({ page }) => {
    await page.goto(path);

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBeTruthy();
    expect(new URL(canonical!).pathname).toBe(path);

    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /.+/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /.+/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", /.+/);

    const types = await jsonLdTypes(page);
    expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
  });
}

test("the home page also declares a Service and an FAQPage", async ({ page }) => {
  await page.goto("/");
  expect(await jsonLdTypes(page)).toEqual(expect.arrayContaining(["Service", "FAQPage"]));
});

test("how-it-works also declares a HowTo", async ({ page }) => {
  await page.goto("/how-it-works");
  expect(await jsonLdTypes(page)).toContain("HowTo");
});

for (const path of PRIVATE_PAGES) {
  test(`${path} is noindex`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
}

test("FAQ answers are in the raw HTML, not only after JavaScript runs", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain("we identify who manufactures it");
  expect(html).toContain("Over forty, across the Americas");
});

test("robots.txt blocks private paths and names the AI crawlers", async ({ request }) => {
  const res = await request.get("/robots.txt");
  expect(res.ok()).toBe(true);
  const text = await res.text();
  expect(text).toContain("Disallow: /admin");
  expect(text).toContain("Disallow: /api/");
  expect(text).toContain("User-Agent: GPTBot");
  expect(text).toContain("User-Agent: ClaudeBot");
  expect(text).toMatch(/Sitemap: https?:\/\/[^/]+\/sitemap\.xml/);
});

test("sitemap.xml lists the public pages only", async ({ request }) => {
  const text = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/how-it-works", "/china-visits", "/quote"]) {
    expect(text).toContain(`${path}</loc>`);
  }
  expect(text).not.toContain("/admin");
  expect(text).not.toContain("/track");
  expect(text).not.toContain("/china-visits/enquire");
});

test("llms.txt and llms-full.txt are plain text", async ({ request }) => {
  for (const path of ["/llms.txt", "/llms-full.txt"]) {
    const res = await request.get(path);
    expect(res.ok()).toBe(true);
    expect(res.headers()["content-type"]).toContain("text/plain");
    expect(await res.text()).toMatch(/^# Droppershub/);
  }
  const full = await (await request.get("/llms-full.txt")).text();
  expect(full).toContain("Do I need to know the supplier already?");
});

test("an FAQ answer is actually visible after its question is opened", async ({ page }) => {
  await page.goto("/");
  const question = page.getByRole("button", { name: "What does a quote actually include?" });
  await question.scrollIntoViewIfNeeded();
  await question.click();

  const panel = page.locator("#faq [role=region]").nth(1);
  await expect(panel).toHaveCSS("opacity", "1");
  await expect(panel.getByText("Goods, domestic freight inside China")).toBeVisible();
  expect(await panel.evaluate((el) => el.hasAttribute("inert"))).toBe(false);

  await question.click();
  await expect(panel).toHaveCSS("opacity", "0");
  expect(await panel.evaluate((el) => el.hasAttribute("inert"))).toBe(true);
});
