import { describe, expect, it } from "vitest";
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  parsePreference,
  resolveTheme,
} from "./theme";

describe("parsePreference", () => {
  it("accepts the two explicit themes", () => {
    expect(parsePreference("light")).toBe("light");
    expect(parsePreference("dark")).toBe("dark");
  });

  it("treats anything else as following the system", () => {
    expect(parsePreference(null)).toBe("system");
    expect(parsePreference("")).toBe("system");
    expect(parsePreference("sepia")).toBe("system");
  });
});

describe("resolveTheme", () => {
  it("lets an explicit choice win over the system", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("follows the system when there is no explicit choice", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
});

describe("THEME_INIT_SCRIPT", () => {
  it("reads the same storage key the toggle writes", () => {
    expect(THEME_INIT_SCRIPT).toContain(THEME_STORAGE_KEY);
  });

  it("sets data-theme and colour-scheme on <html>", () => {
    expect(THEME_INIT_SCRIPT).toContain("dataset.theme");
    expect(THEME_INIT_SCRIPT).toContain("colorScheme");
  });

  it("is a self-contained function call that cannot throw", () => {
    expect(THEME_INIT_SCRIPT.trim().startsWith("(function")).toBe(true);
    expect(THEME_INIT_SCRIPT).toContain("catch");
  });
});
