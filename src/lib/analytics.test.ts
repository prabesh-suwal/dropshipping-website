import { describe, expect, it } from "vitest";
import { CLARITY_PROJECT_ID, isPrivatePath, shouldLoadClarity } from "./analytics";

const HOST = "droppershub.com";
const on = (pathname: string, hostname = HOST) => shouldLoadClarity({ host: HOST, hostname, pathname });

describe("shouldLoadClarity", () => {
  it("records the public pages on the production host", () => {
    for (const path of ["/", "/how-it-works", "/china-visits", "/quote", "/china-visits/enquire"]) {
      expect(on(path), path).toBe(true);
    }
  });

  it("never loads on pages that show a customer's own data", () => {
    for (const path of [
      "/admin",
      "/admin/login",
      "/admin/visits/VC-2026-ABCDEF",
      "/quote/DH-2026-ABCDEF",
      "/track",
      "/china-visits/enquire/VC-2026-ABCDEF",
      "/api/uploads/some-key",
    ]) {
      expect(on(path), path).toBe(false);
    }
  });

  it("ignores every other host, so local runs, previews and tests add no data", () => {
    for (const hostname of ["localhost", "127.0.0.1", "droppershub-preview.vercel.app", "www.droppershub.com"]) {
      expect(on("/", hostname), hostname).toBe(false);
    }
  });
});

describe("isPrivatePath", () => {
  it("matches by prefix and leaves /quote itself public", () => {
    expect(isPrivatePath("/quote")).toBe(false);
    expect(isPrivatePath("/quote/")).toBe(true);
    expect(isPrivatePath("/track")).toBe(true);
  });
});

describe("project id", () => {
  it("is the Clarity project for this site", () => {
    expect(CLARITY_PROJECT_ID).toBe("zsr8s52vk2");
  });
});
