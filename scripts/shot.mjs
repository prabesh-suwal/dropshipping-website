// Usage: node scripts/shot.mjs <url> <out.png> [--w=1280] [--h=800] [--theme=dark]
//        [--reduced=1] [--scroll=#selector] [--y=1200] [--wait=3000] [--nowebgl=1]
import { chromium } from "@playwright/test";

const [, , url, out, ...flags] = process.argv;
if (!url || !out) {
  console.error("usage: node scripts/shot.mjs <url> <out.png> [--flag=value ...]");
  process.exit(1);
}
const o = Object.fromEntries(flags.map((f) => f.replace(/^--/, "").split("=")));

const args = o.nowebgl
  ? ["--disable-gpu", "--disable-webgl", "--disable-webgl2"]
  : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

const browser = await chromium.launch({ args });
const context = await browser.newContext({
  viewport: { width: Number(o.w ?? 1280), height: Number(o.h ?? 800) },
  colorScheme: o.theme === "dark" ? "dark" : "light",
  reducedMotion: o.reduced === "1" ? "reduce" : "no-preference",
});
const page = await context.newPage();
const logs = [];
page.on("console", (m) => m.type() === "error" && logs.push(m.text().slice(0, 160)));
await page.goto(url, { waitUntil: "networkidle" });
if (o.scroll) await page.evaluate((s) => document.querySelector(s)?.scrollIntoView(), o.scroll);
if (o.y) await page.evaluate((y) => window.scrollTo(0, y), Number(o.y));
await page.waitForTimeout(Number(o.wait ?? 3000));
await page.screenshot({ path: out });
const info = await page.evaluate(() => ({
  canvases: document.querySelectorAll("canvas").length,
  title: document.title,
}));
console.log(JSON.stringify({ ...info, errors: logs.filter((l) => !/hmr|WebSocket/i.test(l)) }));
await browser.close();
