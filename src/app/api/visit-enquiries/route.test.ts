import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.fn();
vi.mock("@/lib/db", () => ({ prisma: { visitEnquiry: { create: (...args: unknown[]) => create(...args) } } }));

import { reset } from "@/lib/rate-limit";
import { VISIT_REFERENCE_PATTERN } from "@/lib/reference";
import { POST } from "./route";

const valid = {
  name: "Mei Tan",
  email: "mei@example.com",
  preferredDates: "Late April",
  groupSize: 2,
};

function post(body: unknown, ip = "203.0.113.7") {
  return POST(
    new Request("http://localhost/api/visit-enquiries", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  reset();
  create.mockReset();
  create.mockImplementation(async ({ data }: { data: { ref: string } }) => ({ ref: data.ref }));
});

describe("POST /api/visit-enquiries", () => {
  it("saves a valid enquiry and returns a visit reference", async () => {
    const response = await post({ ...valid, company: "", notes: "" });
    expect(response.status).toBe(201);
    const { ref } = await response.json();
    expect(ref).toMatch(VISIT_REFERENCE_PATTERN);

    const { data } = create.mock.calls[0][0];
    expect(data).toMatchObject({
      ref,
      name: "Mei Tan",
      email: "mei@example.com",
      preferredDates: "Late April",
      groupSize: 2,
      company: null,
      notes: null,
    });
    expect(data).not.toHaveProperty("website");
  });

  it("rejects an invalid enquiry with the issues", async () => {
    const response = await post({ ...valid, email: "nope", groupSize: 0 });
    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.issues.map((i: { path: string[] }) => i.path[0]).sort()).toEqual([
      "email",
      "groupSize",
    ]);
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects a body that is not JSON", async () => {
    expect((await post("{nope")).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("pretends to succeed on a filled honeypot and stores nothing", async () => {
    const response = await post({ ...valid, website: "http://spam.example" });
    expect(response.status).toBe(201);
    expect((await response.json()).ref).toMatch(VISIT_REFERENCE_PATTERN);
    expect(create).not.toHaveBeenCalled();
  });

  it("rate-limits one client after five enquiries an hour, and not others", async () => {
    for (let i = 0; i < 5; i += 1) expect((await post(valid)).status).toBe(201);
    const blocked = await post(valid);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await post(valid, "198.51.100.9")).status).toBe(201);
  });

  it("retries when two enquiries draw the same reference", async () => {
    const collision = new Prisma.PrismaClientKnownRequestError("dup", {
      code: "P2002",
      clientVersion: "test",
    });
    create.mockRejectedValueOnce(collision);
    const response = await post(valid);
    expect(response.status).toBe(201);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("gives up with a 500 after repeated collisions", async () => {
    const collision = new Prisma.PrismaClientKnownRequestError("dup", {
      code: "P2002",
      clientVersion: "test",
    });
    create.mockRejectedValue(collision);
    expect((await post(valid)).status).toBe(500);
    expect(create).toHaveBeenCalledTimes(5);
  });
});
