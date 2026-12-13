# Redesign Phase 6: Admin Console Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the staff console in line with the redesign: a day/night toggle, an inbox with status filters, live search and a "how long has this been waiting" signal, and a quieter, denser layout. No 3D or heavy motion.

**Architecture:** The inbox stays a server component: status and search live in the URL (`/admin?status=open&q=nepal`), so a filtered view can be bookmarked, shared with a colleague and survives a refresh. All query building and the waiting-time rules are pure functions in `src/lib/inbox.ts`, unit-tested. A small client component only debounces the search box and pushes the URL. The request detail page already uses tokens and has the single next-step panel; it only gets the shell changes.

**Tech Stack:** Next.js 16 App Router (`searchParams` is a `Promise`), Prisma 6 + PostgreSQL, Tailwind v4 tokens, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-13-premium-redesign-design.md` (section 5, Admin; rollout phase 6)

## Global Constraints

- Tokens only, no hard-coded colours; day and night both correct. No 3D, no scroll scenes, no entrance animation beyond tiny hover/focus feedback.
- Staff screens are dense and quiet: table rows no taller than they need, small type, one accent for action. One orange (main) button per region; the inbox has none.
- Every admin action still re-checks the session server-side (do not touch `actions.ts` behaviour). Filtering is read-only.
- Search input is user text going into Prisma `contains` filters: it is parameterised by Prisma, trimmed, and capped at 80 characters. Never build SQL strings.
- Do not touch request `HC-2026-ZZDCYG` (the owner's own). Admin credentials are never printed, logged or committed; the signed-in e2e reads `E2E_ADMIN_PASSWORD` from the environment and skips when it is absent.
- `npm run lint`, `npx tsc --noEmit`, `npx vitest run` green after every task. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- If the dev server serves stale CSS: stop it, `rm -rf .next/cache .next/dev/cache`, start again.

---

## File Structure

- Create `src/lib/inbox.ts`, `src/lib/inbox.test.ts` — URL parsing, Prisma filters, waiting-time rules.
- Create `src/components/admin/inbox-controls.tsx` — status chips and the search box.
- Modify `src/app/admin/page.tsx` — filtered inbox.
- Modify `src/components/admin/shell.tsx` — theme toggle, density, quieter badge.
- Modify `src/app/admin/login/page.tsx` — theme toggle.
- Create `e2e/admin.spec.ts`.

---

### Task 1: Inbox rules, tested

**Files:** Create `src/lib/inbox.ts`; Test `src/lib/inbox.test.ts`

**Interfaces:**
- Produces: `STATUS_FILTERS`, `StatusFilter`, `InboxQuery { status: StatusFilter; q: string }`, `parseInboxQuery(params): InboxQuery`, `inboxHref(query: Partial<InboxQuery>): string`, `statusWhere(status): object`, `searchWhere(q): object | undefined`, `waitingHours(createdAt: Date, now: Date): number`, `isOverdue(status: string, createdAt: Date, now: Date): boolean`, `formatWaiting(hours: number): string`.

- [ ] **Step 1: Write the failing tests**

```ts
// src/lib/inbox.test.ts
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
```

- [ ] **Step 2: Run and see them fail**

Run: `npx vitest run src/lib/inbox.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

```ts
// src/lib/inbox.ts
import { normalizeReference } from "./reference";

export const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "SUBMITTED", label: "New" },
  { id: "IN_REVIEW", label: "In review" },
  { id: "QUOTED", label: "Quoted" },
  { id: "APPROVED", label: "Approved" },
  { id: "CANCELLED", label: "Cancelled" },
] as const;

export type StatusFilter = (typeof STATUS_FILTERS)[number]["id"];

export interface InboxQuery {
  status: StatusFilter;
  q: string;
}

const MAX_SEARCH = 80;
const KNOWN = new Set<string>(STATUS_FILTERS.map((f) => f.id));
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the URL. Anything unrecognised falls back to the default view. */
export function parseInboxQuery(params: {
  status?: string | string[];
  q?: string | string[];
}): InboxQuery {
  const status = first(params.status) ?? "all";
  return {
    status: (KNOWN.has(status) ? status : "all") as StatusFilter,
    q: (first(params.q) ?? "").trim().slice(0, MAX_SEARCH),
  };
}

/** The URL for a view, leaving out whatever is the default. */
export function inboxHref(query: Partial<InboxQuery>): string {
  const parts: string[] = [];
  if (query.status && query.status !== "all") parts.push(`status=${encodeURIComponent(query.status)}`);
  if (query.q) parts.push(`q=${encodeURIComponent(query.q)}`);
  return parts.length ? `/admin?${parts.join("&")}` : "/admin";
}

/** Drafts are customers mid-form, never staff work. */
export function statusWhere(status: StatusFilter) {
  if (status === "all") return { status: { not: "DRAFT" as const } };
  if (status === "open") return { status: { in: ["SUBMITTED" as const, "IN_REVIEW" as const] } };
  return { status };
}

export function searchWhere(q: string) {
  if (!q) return undefined;
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  return {
    OR: [
      { ref: contains(normalizeReference(q)) },
      { contactName: contains(q) },
      { company: contains(q) },
      { contactEmail: contains(q) },
    ],
  };
}

const HOUR = 3_600_000;

export function waitingHours(createdAt: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / HOUR));
}

/** The customer was promised a quote within 24 hours of filing. */
export function isOverdue(status: string, createdAt: Date, now: Date): boolean {
  return status === "SUBMITTED" && now.getTime() - createdAt.getTime() > 24 * HOUR;
}

export function formatWaiting(hours: number): string {
  if (hours < 1) return "<1h";
  if (hours < 48) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/lib/inbox.test.ts && npx tsc --noEmit && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/inbox.ts src/lib/inbox.test.ts
git commit -m "Add the inbox filter, search and waiting-time rules"
```

---

### Task 2: The filtered inbox

**Files:** Create `src/components/admin/inbox-controls.tsx`; Modify `src/app/admin/page.tsx`

**Interfaces:**
- Consumes: everything from `@/lib/inbox`.
- Produces: `<InboxControls query counts total />` where `counts: Record<StatusFilter, number>`.

- [ ] **Step 1: The controls**

```tsx
// src/components/admin/inbox-controls.tsx
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { STATUS_FILTERS, inboxHref, type InboxQuery, type StatusFilter } from "@/lib/inbox";

/**
 * Status chips are plain links (they work without JavaScript and every view is
 * a shareable URL). The search box waits for a pause in typing, then replaces
 * the URL so the server re-filters.
 */
export function InboxControls({
  query,
  counts,
}: {
  query: InboxQuery;
  counts: Record<StatusFilter, number>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(query.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the box in step when the URL changes underneath it (back button, chip).
  useEffect(() => setValue(query.q), [query.q]);

  function push(q: string) {
    startTransition(() => router.replace(inboxHref({ status: query.status, q: q.trim() })));
  }

  function onChange(next: string) {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => push(next), 250);
  }

  return (
    <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((filter) => {
          const active = filter.id === query.status;
          return (
            <Link
              key={filter.id}
              href={inboxHref({ status: filter.id, q: query.q })}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm transition-colors",
                active
                  ? "border-ink bg-ink text-paper"
                  : "border-hairline-strong text-ink-muted hover:border-ink-faint hover:text-ink",
              )}
            >
              {filter.label}
              <span
                className={cn(
                  "font-mono text-xs tabular-nums",
                  active ? "text-paper/70" : "text-ink-faint",
                )}
              >
                {counts[filter.id]}
              </span>
            </Link>
          );
        })}
      </nav>

      <div
        className={cn(
          "flex h-11 w-full items-center gap-2 rounded-md border border-hairline-strong bg-surface px-3 transition-colors focus-within:border-cargo lg:max-w-xs",
          pending && "opacity-70",
        )}
      >
        <Search className="size-4 shrink-0 text-ink-faint" aria-hidden />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Reference, name, company, email"
          aria-label="Search requests"
          autoComplete="off"
          spellCheck={false}
          className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setValue("");
              push("");
            }}
            className="grid size-8 shrink-0 place-items-center rounded-sm text-ink-faint hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: The page.** In `src/app/admin/page.tsx`:

  - Signature: `export default async function AdminInboxPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> })`; after the sign-in check, `const query = parseInboxQuery(await searchParams); const now = new Date();`.
  - Replace the single `findMany` with these (in one `Promise.all`):

```ts
const search = searchWhere(query.q);
const [requests, grouped] = await Promise.all([
  prisma.sourcingRequest.findMany({
    where: { ...statusWhere(query.status), ...search },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      items: { select: { quantity: true, _count: { select: { attachments: true } } } },
      _count: { select: { items: true } },
    },
  }),
  // Counts follow the search but not the status chip, so each chip shows what
  // clicking it would give you.
  prisma.sourcingRequest.groupBy({
    by: ["status"],
    where: { status: { not: "DRAFT" }, ...search },
    _count: { _all: true },
  }),
]);

const byStatus = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
const counts: Record<StatusFilter, number> = {
  all: grouped.reduce((sum, g) => sum + g._count._all, 0),
  open: (byStatus.SUBMITTED ?? 0) + (byStatus.IN_REVIEW ?? 0),
  SUBMITTED: byStatus.SUBMITTED ?? 0,
  IN_REVIEW: byStatus.IN_REVIEW ?? 0,
  QUOTED: byStatus.QUOTED ?? 0,
  APPROVED: byStatus.APPROVED ?? 0,
  CANCELLED: byStatus.CANCELLED ?? 0,
};
const overdue = requests.filter((r) => isOverdue(r.status, r.createdAt, now)).length;
```

  - Header summary line becomes `{counts.open} open · {counts.all} total` plus, when `overdue > 0`, a `text-flag` `· {overdue} overdue`.
  - Render `<InboxControls query={query} counts={counts} />` under the header.
  - Add `<p aria-live="polite" className="sr-only">{requests.length} requests shown</p>`.
  - Replace the empty state: when `requests.length === 0` and (`query.q` or `query.status !== "all"`) show "No requests match." with a `Link href="/admin"` "Clear filters"; otherwise keep the existing "No requests yet" state.
  - Table: add a final column heading `"Waiting"` after Status; cell `<td className="px-4 py-2.5 font-mono text-xs tabular-nums">` showing `formatWaiting(waitingHours(request.createdAt, now))`, coloured `text-flag font-medium` plus a leading "Overdue " word when `isOverdue(...)` (colour is never the only signal), else `text-ink-muted`. Tighten body cells from `py-3` to `py-2.5`. Bump `min-w-[860px]` to `min-w-[940px]`.

- [ ] **Step 3: Verify and commit**

Run `npx tsc --noEmit && npm run lint && npx vitest run`. Visual check happens in Task 4 once there is a session.

```bash
git add src/components/admin/inbox-controls.tsx src/app/admin/page.tsx
git commit -m "Add status filters, live search and waiting time to the admin inbox"
```

---

### Task 3: Shell: theme toggle, density, quieter badges

**Files:** Modify `src/components/admin/shell.tsx`, `src/app/admin/login/page.tsx`

**Interfaces:** Consumes `ThemeToggle` from `@/components/site/theme-toggle` (check its props first: it takes `onDark?: boolean` and `className?: string`).

- [ ] **Step 1: Shell.** In `AdminShell`:
  - import `ThemeToggle`; put `<ThemeToggle />` immediately before the sign-out `<form>`, wrapping both in `<div className="flex items-center gap-1">`.
  - change `<main className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6">` to `py-8`.
  - make `StatusBadge` quieter and unambiguous in both themes: a small dot plus text instead of a filled pill for everything but `SUBMITTED`:

```tsx
const DOT: Record<string, string> = {
  SUBMITTED: "bg-cargo",
  IN_REVIEW: "bg-teal",
  QUOTED: "bg-cleared",
  APPROVED: "bg-cleared",
  CANCELLED: "bg-flag",
  DRAFT: "bg-ink-faint",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-ink">
      <span aria-hidden className={`size-2 rounded-full ${DOT[status] ?? DOT.DRAFT}`} />
      {status.replace("_", " ")}
    </span>
  );
}
```

  (Remove the now-unused `STATUS_STYLES`.)

- [ ] **Step 2: Login.** Add `<ThemeToggle className="absolute right-4 top-4" />` inside a `relative` wrapper on the login `<main>` (add `relative` to its className) so the sign-in page can also be switched.

- [ ] **Step 3: Verify and commit**

Run `npx tsc --noEmit && npm run lint`.

```bash
git add src/components/admin/shell.tsx src/app/admin/login/page.tsx
git commit -m "Add the theme toggle to the admin, tighten it and quieten the status badge"
```

---

### Task 4: Verify with a real session, add the signed-in e2e

**Files:** Create `e2e/admin.spec.ts`

- [ ] **Step 1: The signed-in e2e** (skips when the password is not provided; it never appears in the repo):

```ts
// e2e/admin.spec.ts
import { expect, test } from "@playwright/test";

const PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test.describe("signed-in inbox", () => {
  test.skip(!PASSWORD, "set E2E_ADMIN_PASSWORD to run the signed-in admin tests");

  test.beforeEach(async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Password").fill(PASSWORD!);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("filters by status and keeps the filter in the URL", async ({ page }) => {
    await page.getByRole("link", { name: /^Approved/ }).click();
    await expect(page).toHaveURL(/status=APPROVED/);
    const statuses = await page.locator("tbody tr td:nth-child(7)").allTextContents();
    expect(statuses.length).toBeGreaterThan(0);
    for (const status of statuses) expect(status.trim()).toBe("APPROVED");
  });

  test("searches by reference however it is typed, then clears", async ({ page }) => {
    await page.getByLabel("Search requests").fill("hc2026ve2yc0");
    await expect(page).toHaveURL(/q=hc2026ve2yc0/);
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "HC-2026-VE2YC0" })).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("says so when nothing matches", async ({ page }) => {
    await page.getByLabel("Search requests").fill("zzzz-no-such-customer");
    await expect(page.getByText("No requests match.")).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });

  test("the theme toggle works in the console", async ({ page }) => {
    await page.getByRole("button", { name: /theme|dark|light/i }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", /dark|light/);
  });
});
```

(Adjust the toggle's accessible name and the status column index to match the rendered markup if they differ; read the page before asserting.)

- [ ] **Step 2: Sign in for screenshots without exposing the password.** Obtain `E2E_ADMIN_PASSWORD` for the shell without printing it (the owner gave the password in chat for local development of this console). Drive Playwright with it to capture: inbox default, `?status=open`, a search with results, a search with none, the detail page of `HC-2026-VE2YC0`, and the login page, each in day, night, at 390 and 1280 wide. Never `echo` the value.

- [ ] **Step 3: Run everything**

```bash
npm run lint && npx tsc --noEmit && npx vitest run && E2E_ADMIN_PASSWORD="$E2E_ADMIN_PASSWORD" npx playwright test
```

Expected: all green; the admin e2e runs (not skipped) when the variable is set. Check for horizontal overflow and console errors on every admin page at 390 / 768 / 1280.

- [ ] **Step 4: Commit and report**

```bash
git add e2e/admin.spec.ts
git commit -m "Add signed-in end-to-end tests for the admin inbox"
```

Report what changed, what was verified and how, anything not verified, and that the redesign's six phases are now complete. Do not start new work unasked. Mention leftover audit items not done (a dedicated, confirm-guarded "Cancel request" action; per-person admin accounts).

---

## Self-Review Notes

- Spec coverage: admin on the same tokens in day and night (toggle added; tokens were already used), quieter and denser (row/padding/badge changes), inbox status filters and search (Tasks 1 to 2), request page keeps the single next-step panel (untouched), no 3D or heavy motion (none added). Extra, small and relevant to the stated 24-hour quote promise: a waiting-time column with an overdue marker.
- Types: `StatusFilter` ids are the Prisma status values plus `all`/`open`; `counts` is keyed by `StatusFilter`; `InboxControls` and the page share `InboxQuery`.
- Not unit-testable: the look in day and night and the feel of search (screenshots and the signed-in e2e in Task 4).
