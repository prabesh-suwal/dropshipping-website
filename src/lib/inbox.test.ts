import { describe, expect, it } from "vitest";
import {
  formatWaiting,
  inboxHref,
  isOverdue,
  parseInboxQuery,
  searchWhere,
  statusWhere,
  waitingHours,
} from "./inbox";

describe("parseInboxQuery", () => {
  it("defaults to everything with no search", () => {
    expect(parseInboxQuery({})).toEqual({ status: "all", q: "" });
  });

  it("accepts known statuses and ignores unknown ones", () => {
    expect(parseInboxQuery({ status: "QUOTED" }).status).toBe("QUOTED");
    expect(parseInboxQuery({ status: "open" }).status).toBe("open");
    expect(parseInboxQuery({ status: "DROP TABLE" }).status).toBe("all");
  });

  it("takes the first value of a repeated parameter, trims and caps the search", () => {
    expect(parseInboxQuery({ q: ["  nepal ", "x"] }).q).toBe("nepal");
    expect(parseInboxQuery({ q: "a".repeat(200) }).q).toHaveLength(80);
  });
});

describe("inboxHref", () => {
  it("omits defaults and encodes the rest", () => {
    expect(inboxHref({})).toBe("/admin");
    expect(inboxHref({ status: "all", q: "" })).toBe("/admin");
    expect(inboxHref({ status: "open" })).toBe("/admin?status=open");
    expect(inboxHref({ status: "QUOTED", q: "a b&c" })).toBe("/admin?status=QUOTED&q=a%20b%26c");
    expect(inboxHref({ q: "nepal" })).toBe("/admin?q=nepal");
  });
});

describe("statusWhere", () => {
  it("never shows drafts", () => {
    expect(statusWhere("all")).toEqual({ status: { not: "DRAFT" } });
  });

  it("maps open to new and in-review, and a status to itself", () => {
    expect(statusWhere("open")).toEqual({ status: { in: ["SUBMITTED", "IN_REVIEW"] } });
    expect(statusWhere("QUOTED")).toEqual({ status: "QUOTED" });
  });
});

describe("searchWhere", () => {
  it("is undefined for an empty search", () => {
    expect(searchWhere("")).toBeUndefined();
  });

  it("searches reference, name, company and email, case-insensitively", () => {
    const where = searchWhere("nepal") as { OR: Record<string, unknown>[] };
    expect(where.OR).toHaveLength(4);
    expect(where.OR).toContainEqual({ contactName: { contains: "nepal", mode: "insensitive" } });
    expect(where.OR).toContainEqual({ company: { contains: "nepal", mode: "insensitive" } });
    expect(where.OR).toContainEqual({ contactEmail: { contains: "nepal", mode: "insensitive" } });
  });

  it("finds a reference however it was typed", () => {
    const where = searchWhere("hc2026k4r9tq") as { OR: Record<string, unknown>[] };
    expect(where.OR).toContainEqual({ ref: { contains: "HC-2026-K4R9TQ", mode: "insensitive" } });
  });
});

describe("searchWhere with partial references", () => {
  const refTerm = (q: string) =>
    ((searchWhere(q) as { OR: { ref?: { contains: string } }[] }).OR.find((c) => c.ref)?.ref
      ?.contains);

  it("restores the hyphens in a reference that is still being typed", () => {
    expect(refTerm("hc")).toBe("HC");
    expect(refTerm("HC20")).toBe("HC-20");
    expect(refTerm("hc2026")).toBe("HC-2026");
    expect(refTerm("hc2026zzdc")).toBe("HC-2026-ZZDC");
    expect(refTerm("HC-2026-ZZ")).toBe("HC-2026-ZZ");
  });

  it("searches the code part on its own too, as staff quote the last six characters", () => {
    expect(refTerm("74d5n0")).toBe("74d5n0");
  });
});

describe("waiting time", () => {
  const created = new Date("2026-12-13T00:00:00Z");
  const after = (hours: number) => new Date(created.getTime() + hours * 3_600_000);

  it("counts whole hours", () => {
    expect(waitingHours(created, after(5.9))).toBe(5);
    expect(waitingHours(created, created)).toBe(0);
    expect(waitingHours(after(2), created)).toBe(0); // never negative
  });

  it("is overdue only for new requests past the 24 hour promise", () => {
    expect(isOverdue("SUBMITTED", created, after(24))).toBe(false);
    expect(isOverdue("SUBMITTED", created, after(25))).toBe(true);
    expect(isOverdue("IN_REVIEW", created, after(80))).toBe(false);
    expect(isOverdue("QUOTED", created, after(80))).toBe(false);
  });

  it("formats compactly", () => {
    expect(formatWaiting(0)).toBe("<1h");
    expect(formatWaiting(7)).toBe("7h");
    expect(formatWaiting(47)).toBe("47h");
    expect(formatWaiting(48)).toBe("2d");
    expect(formatWaiting(100)).toBe("4d");
  });
});
