import { describe, expect, it } from "vitest";
import { parseVisitQuery, visitHref, visitSearchWhere, visitStatusWhere } from "./visit-inbox";

describe("parseVisitQuery", () => {
  it("defaults to everything with no search", () => {
    expect(parseVisitQuery({})).toEqual({ status: "all", q: "" });
  });

  it("accepts known statuses and ignores unknown ones", () => {
    expect(parseVisitQuery({ status: "CONTACTED" }).status).toBe("CONTACTED");
    expect(parseVisitQuery({ status: "open" }).status).toBe("open");
    expect(parseVisitQuery({ status: "DROP TABLE" }).status).toBe("all");
  });

  it("takes the first value, trims and caps the search", () => {
    expect(parseVisitQuery({ q: ["  mei ", "x"] }).q).toBe("mei");
    expect(parseVisitQuery({ q: "a".repeat(200) }).q).toHaveLength(80);
  });
});

describe("visitHref", () => {
  it("omits defaults and encodes the rest", () => {
    expect(visitHref({})).toBe("/admin/visits");
    expect(visitHref({ status: "NEW", q: "a b" })).toBe("/admin/visits?status=NEW&q=a%20b");
  });
});

describe("visitStatusWhere", () => {
  it("shows everything for all, new and contacted for open, and one status otherwise", () => {
    expect(visitStatusWhere("all")).toEqual({});
    expect(visitStatusWhere("open")).toEqual({ status: { in: ["NEW", "CONTACTED"] } });
    expect(visitStatusWhere("CLOSED")).toEqual({ status: "CLOSED" });
  });
});

describe("visitSearchWhere", () => {
  it("is undefined for an empty search", () => {
    expect(visitSearchWhere("")).toBeUndefined();
  });

  it("restores hyphens in a half-typed visit reference", () => {
    const where = visitSearchWhere("vc2026k4");
    expect(where?.OR[0]).toEqual({ ref: { contains: "VC-2026-K4", mode: "insensitive" } });
  });

  it("searches the last characters of a reference and the contact fields as typed", () => {
    const where = visitSearchWhere("K4R9TQ");
    expect(where?.OR[0]).toEqual({ ref: { contains: "K4R9TQ", mode: "insensitive" } });
    const fields = where?.OR.slice(1).map((clause) => Object.keys(clause)[0]);
    expect(fields).toEqual(["name", "company", "email"]);
  });
});
