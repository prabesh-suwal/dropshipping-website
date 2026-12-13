# Redesign Phase 5: Customer Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the quote wizard, confirmation, track and how-it-works screens the same motion and instant feedback as the home page, without heavy scenes: gliding step transitions, a confirmation moment where the check draws in, a timeline that animates to the current stage, live reference feedback on Track, and a scroll rail on How it works.

**Architecture:** Mostly CSS. A handful of small keyframe utilities (`rise-in`, `pop-in`, `fill-down`, `draw`) in `globals.css` give server components motion with no client JS and no hydration risk; the existing global reduced-motion rule collapses them. The only new client component is `StageList` (scroll rail). The one new piece of logic, `referenceStatus`, is pure and unit-tested. Every screen keeps showing all of its content with motion off.

**Tech Stack:** Next.js 16 App Router, Tailwind v4 tokens, `motion` 14 (`useScroll`), Vitest, Playwright, `scripts/shot.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-13-premium-redesign-design.md` (section 5: wizard, confirmation, track, how it works; rollout phase 5)

## Global Constraints

- Interface feedback under 400 ms; animate `transform` and `opacity` only. Prefer CSS keyframes; no new heavy scenes on these screens.
- Reduced motion: content is fully visible, nothing waits on an animation. Use the project hook `useReducedMotion` from `@/components/motion/use-reduced-motion` (never motion's own) in any client component.
- One orange main button per screen region; tokens only, no hard-coded hex; works in day and night.
- Do not touch request `HC-2026-ZZDCYG` (the owner's own). Test refs for screenshots: `HC-2026-VE2YC0` (in review), `HC-2026-JDV36E` (approved).
- `npm run lint`, `npx tsc --noEmit`, `npx vitest run` green after every task. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Running `e2e/quote-flow.spec.ts` files one more test request in the dev database; run it once, at the end.

---

## File Structure

- Modify `src/lib/reference.ts`, `src/lib/reference.test.ts` — `referenceStatus`.
- Modify `src/components/site/track-form.tsx` — live feedback.
- Modify `src/app/globals.css` — motion utilities and zero delays under reduced motion.
- Modify `src/components/quote/status-timeline.tsx` — animated stages.
- Modify `src/app/quote/[ref]/page.tsx` — confirmation moment.
- Modify `src/components/quote/wizard.tsx` — step transitions, stepper check pop.
- Create `src/components/how/stage-list.tsx`; modify `src/app/how-it-works/page.tsx`.
- Modify `e2e/quote-flow.spec.ts`; create `e2e/customer-screens.spec.ts`.

---

### Task 1: Live reference feedback on Track

**Files:** Modify `src/lib/reference.ts`, `src/lib/reference.test.ts`, `src/components/site/track-form.tsx`

**Interfaces:**
- Produces: `type ReferenceStatus = "empty" | "partial" | "valid" | "invalid"`, `referenceStatus(input: string): ReferenceStatus`.
- Consumes (existing): `isValidReference`, `normalizeReference`.

- [ ] **Step 1: Write the failing tests** (append to `src/lib/reference.test.ts`, importing `referenceStatus` alongside the existing imports)

```ts
describe("referenceStatus", () => {
  it("is empty for blank input", () => {
    expect(referenceStatus("")).toBe("empty");
    expect(referenceStatus("   ")).toBe("empty");
  });

  it("is valid for a reference however it was typed", () => {
    expect(referenceStatus("HC-2026-K4R9TQ")).toBe("valid");
    expect(referenceStatus("hc2026k4r9tq")).toBe("valid");
    expect(referenceStatus(" hc 2026 k4r9tq ")).toBe("valid");
  });

  it("is partial while it could still become a reference", () => {
    for (const typing of ["H", "HC", "HC-20", "HC-2026", "HC-2026-K4R"]) {
      expect(referenceStatus(typing)).toBe("partial");
    }
  });

  it("is invalid once it cannot become a reference", () => {
    for (const bad of ["ABC", "HC-2026-K4R9TQX", "HC-2026-K4R9TO", "HC-2026-K4RO", "12345"]) {
      expect(referenceStatus(bad)).toBe("invalid");
    }
  });
});
```

- [ ] **Step 2: Run and see them fail**

Run: `npx vitest run src/lib/reference.test.ts`
Expected: FAIL (`referenceStatus` is not a function).

- [ ] **Step 3: Implement** (append to `src/lib/reference.ts`)

```ts
export type ReferenceStatus = "empty" | "partial" | "valid" | "invalid";

/**
 * Where a half-typed reference stands, for feedback while the buyer types.
 * "partial" means it could still become valid, so it must not be flagged.
 */
export function referenceStatus(input: string): ReferenceStatus {
  const trimmed = input.trim();
  if (!trimmed) return "empty";
  if (isValidReference(trimmed)) return "valid";

  const compact = trimmed.toUpperCase().replace(/[\s-]/g, "");
  const couldGrow =
    compact.length < 12 &&
    /^(H|HC\d{0,4}|HC\d{4}[0-9ABCDEFGHJKMNPQRSTVWXYZ]{0,5})$/.test(compact);
  return couldGrow ? "partial" : "invalid";
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/lib/reference.test.ts`
Expected: PASS.

- [ ] **Step 5: Wire it into `TrackForm`**

Replace the body of `src/components/site/track-form.tsx` with a controlled input. Keep the file's doc comment; the new component:

```tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Search, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { normalizeReference, referenceStatus } from "@/lib/reference";

export function TrackForm({ initialRef, submitted }: { initialRef: string; submitted: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(initialRef);

  const status = referenceStatus(value);
  const showServerError = submitted && !pending && value.trim() === initialRef.trim();

  return (
    <form
      action="/track"
      method="get"
      className="mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        if (status !== "valid") return;
        startTransition(() =>
          router.push(`/track?ref=${encodeURIComponent(normalizeReference(value))}`),
        );
      }}
    >
      <label htmlFor="ref" className="eyebrow">
        Reference
      </label>
      <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
        <div
          className={cn(
            "flex flex-1 items-center gap-3 rounded-md border bg-surface px-4 shadow-card transition-colors focus-within:border-cargo",
            status === "valid" ? "border-cleared/50" : "border-hairline-strong",
          )}
        >
          <Search className="size-[18px] shrink-0 text-ink-faint" aria-hidden />
          <input
            id="ref"
            name="ref"
            required
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="HC-2026-K4R9TQ"
            aria-invalid={status === "invalid" || showServerError || undefined}
            aria-describedby="ref-feedback"
            className="h-12 w-full min-w-0 bg-transparent font-mono text-sm uppercase tracking-[0.06em] text-ink outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-faint/70"
          />
          {status === "valid" && <Check className="pop-in size-[18px] shrink-0 text-cleared" aria-hidden />}
        </div>
        <Button
          type="submit"
          size="lg"
          disabled={pending || status !== "valid"}
          aria-busy={pending || undefined}
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {pending ? "Looking" : "Find it"}
        </Button>
      </div>

      <div id="ref-feedback" aria-live="polite" className="min-h-6">
        {status === "valid" && !pending && (
          <p className="mt-3 flex items-center gap-2 text-sm text-cleared">
            <Check className="size-4 shrink-0" aria-hidden />
            Looks right
          </p>
        )}
        {status === "invalid" && (
          <p className="mt-3 text-sm text-ink-muted">
            A reference is HC, the year, then six letters or digits, like HC-2026-K4R9TQ.
          </p>
        )}
        {showServerError && status === "valid" && (
          <p
            id="ref-error"
            className="mt-3 flex items-start gap-2 rounded-sm border border-flag/30 bg-flag-wash px-4 py-3 text-sm text-flag"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            No request matches that reference. Check it against your confirmation email.
          </p>
        )}
      </div>
    </form>
  );
}
```

(`pop-in` is added in Task 2; until then the class is inert.)

- [ ] **Step 6: Verify and commit**

Run: `npx tsc --noEmit && npm run lint && npx vitest run`
Expected: green.

```bash
git add src/lib/reference.ts src/lib/reference.test.ts src/components/site/track-form.tsx
git commit -m "Give the track form live feedback on the reference as it is typed"
```

---

### Task 2: Motion utilities and the animated status timeline

**Files:** Modify `src/app/globals.css`, `src/components/quote/status-timeline.tsx`

**Interfaces:**
- Produces CSS classes: `.rise-in`, `.pop-in`, `.fill-down`, `.draw`. Each honours a per-element `--i` (integer) as a stagger index (70 ms steps).

- [ ] **Step 1: Add the utilities** (append to `src/app/globals.css`, after the existing reduced-motion block)

```css
/* ---- Entrance utilities for server components -------------------------
   Pure CSS so a page can animate without client JS or hydration risk.
   `both` fill keeps the first frame hidden during the stagger delay and the
   last frame in place afterwards. Set `--i` inline to stagger siblings. */
@keyframes rise-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}
@keyframes pop-in {
  from { opacity: 0; transform: scale(0.6); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes fill-down {
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
}
@keyframes draw {
  to { stroke-dashoffset: 0; }
}

.rise-in,
.pop-in,
.fill-down {
  animation-fill-mode: both;
  animation-delay: calc(var(--i, 0) * 70ms);
}
.rise-in { animation-name: rise-in; animation-duration: 420ms; animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1); }
.pop-in { animation-name: pop-in; animation-duration: 320ms; animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1); }
.fill-down { animation-name: fill-down; animation-duration: 420ms; animation-timing-function: ease-out; transform-origin: top; }
/* Needs pathLength={1} on the SVG path. */
.draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: draw 520ms ease-out forwards;
  animation-delay: calc(var(--i, 0) * 70ms + 150ms);
}

@media (prefers-reduced-motion: reduce) {
  .rise-in, .pop-in, .fill-down, .draw {
    animation-delay: 0s !important;
  }
}
```

- [ ] **Step 2: Animate the timeline**

In `status-timeline.tsx`, give the `li` a stagger index and animate the done pieces. Changes inside the `STAGES.map`:

- On `<li ...>` add `style={{ "--i": index } as React.CSSProperties}` and append `rise-in` to its className.
- On the connector `span` (the `absolute left-[11px] top-6 ...` one), append `done && "fill-down"` to its `cn(...)`.
- On the done check icon: `<Check className="pop-in size-3 text-paper" strokeWidth={3} />`.
- For the current stage, replace `<span className="size-2 rounded-full bg-ink" />` with:

```tsx
<>
  <span className="size-2 rounded-full bg-ink" />
  <span aria-hidden className="absolute inset-[-2px] animate-ping rounded-full border-2 border-ink opacity-25" />
</>
```

- [ ] **Step 3: Verify and commit**

Run `npx tsc --noEmit && npm run lint`. Screenshot `http://localhost:3000/quote/HC-2026-VE2YC0` and `.../HC-2026-JDV36E` with `scripts/shot.mjs` (day, night, and `--reduced=1`). Expected: stages rise in one after another, done connectors fill downward, done checks pop, the current stage has a soft pulsing ring; with reduced motion everything is simply there; the approved request shows four done stages.

```bash
git add src/app/globals.css src/components/quote/status-timeline.tsx
git commit -m "Add CSS entrance utilities and animate the status timeline to the current stage"
```

---

### Task 3: The confirmation moment

**Files:** Modify `src/app/quote/[ref]/page.tsx`

- [ ] **Step 1: A drawn success mark.** Add above `RequestPage`:

```tsx
/** The check draws itself in: the one celebratory beat on the page. */
function SuccessMark() {
  return (
    <span
      aria-hidden
      className="pop-in mb-6 grid size-14 place-items-center rounded-full bg-cleared/15 text-cleared"
    >
      <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path className="draw" pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}
```

- [ ] **Step 2: Use it.** In the page header, render `{justSubmitted && <SuccessMark />}` as the first child of the `max-w-2xl` div, and drop the small `CircleCheck` from the eyebrow (remove it and its import if now unused).

- [ ] **Step 3: Stagger the rest.** Add `rise-in` and `style={{ "--i": 1 } as React.CSSProperties}` to the reference card (the `inline-flex ... shadow-card` div). In the "What happens next" list change `.map(([when, what]) => (` to `.map(([when, what], index) => (` and put `rise-in` plus `style={{ "--i": index + 2 } as React.CSSProperties}` on each `<li>`.

- [ ] **Step 4: Verify and commit**

Run `npx tsc --noEmit && npm run lint`. The "just submitted" view needs a request in status `SUBMITTED`; none of the test requests is. To see it without touching data, temporarily render with `justSubmitted = true` locally via a throwaway edit, screenshot, then revert the edit (do not commit it), or verify it in Task 6 when the quote-flow e2e files a new request and lands on this page. Expected: the badge pops, the check draws, then the heading, reference card and next steps rise in order; with reduced motion all of it is shown at once.

```bash
git add "src/app/quote/[ref]/page.tsx"
git commit -m "Add the confirmation moment: a drawn check and a staggered summary"
```

---

### Task 4: Wizard step transitions

**Files:** Modify `src/components/quote/wizard.tsx`

- [ ] **Step 1: Re-run the entrance on every step.** Give the step header and each step's root element the `rise-in` class and key them by step so the animation replays on change:

  - `<header className="mt-8">` becomes `<header key={step} className="rise-in mt-8">`.
  - For each of `{step === 0 && (`, `{step === 1 && (`, `{step === 2 && (`, add `rise-in` to the class list of the root element returned (and `style={{ "--i": 1 } as React.CSSProperties}` so the body follows the header). Do not change anything inside them.

- [ ] **Step 2: Pop the stepper check.** In the stepper, change `<Check className="size-3.5" />` to `<Check className="pop-in size-3.5" />` (it mounts when a step becomes done, so it plays once).

- [ ] **Step 3: Verify and commit**

Run `npx tsc --noEmit && npm run lint`. Check by hand in the browser at `/quote` (add a product link, Continue, Back): the panel eases in each time, the progress bar still glides, completed steps show a popping check; with `--reduced=1` there is no movement. No layout shift, and the focus/scroll-to-error behaviour still works (submit an empty step 2 and confirm the error scrolls into view).

```bash
git add src/components/quote/wizard.tsx
git commit -m "Ease the wizard steps in and pop the completed-step check"
```

---

### Task 5: How it works, with a scroll rail

**Files:** Create `src/components/how/stage-list.tsx`; Modify `src/app/how-it-works/page.tsx`

**Interfaces:**
- Produces: `<StageList stages={readonly { label: string; body: string }[]} />`.
- Consumes: `Reveal` (`as="li"`), `useReducedMotion` (`@/components/motion/use-reduced-motion`).

- [ ] **Step 1: The component**

```tsx
// src/components/how/stage-list.tsx
"use client";

import { useRef } from "react";
import { motion, useScroll } from "motion/react";
import { Reveal } from "@/components/motion/reveal";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";

export interface Stage {
  label: string;
  body: string;
}

/**
 * The five stages with a thin rail that fills as you read down them: the same
 * story as the home journey, without pinning anything.
 */
export function StageList({ stages }: { stages: readonly Stage[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });

  return (
    <ol ref={ref} className="relative mt-16 border-t border-hairline pl-6 md:pl-8">
      <span aria-hidden className="absolute bottom-0 left-0 top-0 w-px bg-hairline-strong" />
      <motion.span
        aria-hidden
        className="absolute bottom-0 left-0 top-0 w-0.5 origin-top bg-teal"
        style={{ scaleY: reduced ? 1 : scrollYProgress }}
      />
      {stages.map((stage, index) => (
        <Reveal
          as="li"
          key={stage.label}
          className="grid gap-x-10 gap-y-3 border-b border-hairline py-9 md:grid-cols-[4rem_minmax(0,22rem)_minmax(0,1fr)]"
        >
          <span className="font-mono text-xs tracking-[0.16em] text-ink">
            {String(index + 1).padStart(2, "0")}
          </span>
          <h2 className="font-display text-xl font-bold tracking-[-0.015em] text-ink">
            {stage.label}
          </h2>
          <p className="text-base leading-relaxed text-ink-muted">{stage.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}
```

- [ ] **Step 2: Use it.** In `src/app/how-it-works/page.tsx` replace the whole `<ol className="mt-16 border-t border-hairline"> ... </ol>` block with `<StageList stages={STAGES} />` and add `import { StageList } from "@/components/how/stage-list";`. Wrap `main` content so the rail's 0.5 px overhang cannot cause horizontal scroll: if the page overflows, add `overflow-x-clip` to `<main>`.

- [ ] **Step 3: Verify and commit**

Run `npx tsc --noEmit && npm run lint`. Screenshots at three scroll positions (top, middle, bottom of the list) in day and night, plus `--reduced=1` and 390px wide. Expected: the teal rail grows with the scroll, rows reveal as they arrive, with reduced motion the rail is full and rows are all visible, no horizontal overflow, the sources/shipping/inspection sections below are unchanged.

```bash
git add src/components/how/stage-list.tsx src/app/how-it-works/page.tsx
git commit -m "Add a scroll rail and staggered stages to How it works"
```

---

### Task 6: Tests, repair the quote-flow, verify everything

**Files:** Modify `e2e/quote-flow.spec.ts`; Create `e2e/customer-screens.spec.ts`

- [ ] **Step 1: Repair the stale quote-flow test.** "What is it?" now sits inside the collapsed details of each product. In `e2e/quote-flow.spec.ts`, immediately before `await page.getByLabel("What is it?").fill(...)`, add:

```ts
  await page.getByRole("button", { name: /Add details/ }).click();
```

- [ ] **Step 2: New e2e tests**

```ts
// e2e/customer-screens.spec.ts
import { expect, test } from "@playwright/test";

test.describe("track form feedback", () => {
  test("confirms a well-formed reference however it is typed", async ({ page }) => {
    await page.goto("/track");
    const find = page.getByRole("button", { name: "Find it" });
    await expect(find).toBeDisabled();
    await page.getByLabel("Reference").fill("hc2026k4r9tq");
    await expect(page.getByText("Looks right")).toBeVisible();
    await expect(find).toBeEnabled();
  });

  test("explains a reference that cannot be right and blocks the search", async ({ page }) => {
    await page.goto("/track");
    await page.getByLabel("Reference").fill("nonsense");
    await expect(page.getByText(/HC, the year, then six letters or digits/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Find it" })).toBeDisabled();
  });
});

test.describe("how it works", () => {
  test("shows all five stages", async ({ page }) => {
    await page.goto("/how-it-works");
    await expect(page.getByRole("heading", { name: "You send it" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "We consolidate and ship" })).toBeAttached();
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("hydrates cleanly with every stage visible", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/how-it-works");
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
      await expect(page.locator('main [style*="opacity: 0"]')).toHaveCount(0);
    });
  });
});
```

- [ ] **Step 3: Run everything**

```bash
npm run lint && npx tsc --noEmit && npx vitest run && npx playwright test
```

Expected: all green, including the repaired `quote-flow` (which files one more test request) and the earlier suites. If `quote-flow` still fails, read the failure and fix the test or the code; do not skip it.

- [ ] **Step 4: Final visual pass.** Screenshots in day, night, 390 / 768 / 1280 wide, and reduced motion, of: `/quote` (steps 1 and 3), a request page (`HC-2026-VE2YC0` and `HC-2026-JDV36E`), the freshly filed confirmation (the quote-flow lands on it; capture it with a Playwright run that pauses after submit), `/track` with a valid and an invalid reference typed, and `/how-it-works`. Check no horizontal overflow and no console errors.

- [ ] **Step 5: Commit and report**

```bash
git add e2e
git commit -m "Repair the quote-flow test and cover the track form and How it works"
```

Report to the owner: what changed on each screen, what was verified by screenshot and test, anything not verified. Note that the Phase 6 admin pass is next and not started.

---

## Self-Review Notes

- Spec coverage: wizard (gliding progress already present; step transitions and stepper success state added), confirmation (check draws in, summary, next steps with a real deadline, copy-reference already present), track (instant feedback; timeline animates to the current step via Task 2), how it works (same story language, lighter, no pinned scene). Deliberately not added: heavy scenes on these screens (spec says interface feedback only).
- Types: `referenceStatus` returns `ReferenceStatus`, used only by `TrackForm`; `Stage` matches the page's `STAGES` shape (`label`, `body`).
- Not unit-testable: how the motion feels; checked by screenshots and by hand in Tasks 2 to 5.
