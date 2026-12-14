import { describe, expect, it } from "vitest";
import { SITE_URL } from "@/lib/seo/config";
import { PRIVATE_PATHS } from "@/lib/seo/private-paths";
import robots, { AI_CRAWLERS } from "./robots";

describe("robots", () => {
  const result = robots();
  const rules = Array.isArray(result.rules) ? result.rules : [result.rules];

  it("allows everyone on public pages and blocks every private path", () => {
    const everyone = rules.find((r) => r.userAgent === "*");
    expect(everyone?.allow).toBe("/");
    expect(everyone?.disallow).toEqual(PRIVATE_PATHS);
    for (const path of ["/admin", "/api/", "/quote/", "/track", "/china-visits/enquire/"]) {
      expect(PRIVATE_PATHS).toContain(path);
    }
  });

  it("names the AI crawlers and gives them the same private-path blocks", () => {
    for (const bot of [
      "GPTBot",
      "OAI-SearchBot",
      "ChatGPT-User",
      "ClaudeBot",
      "Claude-SearchBot",
      "PerplexityBot",
      "Google-Extended",
    ]) {
      expect(AI_CRAWLERS).toContain(bot);
    }
    const ai = rules.find((r) => Array.isArray(r.userAgent) && r.userAgent.includes("GPTBot"));
    expect(ai?.allow).toBe("/");
    expect(ai?.disallow).toEqual(PRIVATE_PATHS);
  });

  it("points at the sitemap on the site origin", () => {
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });
});
