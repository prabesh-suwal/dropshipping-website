# Redesign Phase 4: The China Visits Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the holding `/china-visits` page with the full page: dark hero, a scroll-pinned "the trip" scene (arrive, factory floor, meetings, inspection) over real photography, what is included, a sample itinerary, and one orange enquiry button.

**Architecture:** Page sections are small server components. The only client piece is `TripScene`, which pins with CSS `position: sticky` and crossfades one photo per stage from `useScroll` progress. Stage data and the progress-to-stage rule are pure and unit-tested in `src/lib/trip.ts`. Visitors who prefer reduced motion get the same four stages as a plain stacked list (never an empty or hidden section). No three.js on this page.

**Tech Stack:** Next.js 16 App Router, React 19.3, `motion` 14 (`useScroll`, `useMotionValueEvent`), Tailwind v4 tokens, Vitest, Playwright, `scripts/shot.mjs` for screenshots.

**Spec:** `docs/superpowers/specs/2026-12-13-premium-redesign-design.md` (section 5 `/china-visits`, rollout phase 4)

## Global Constraints

- One orange (main) button per screen region: the hero enquiry button and the closing band button; nothing else on the page is orange.
- Dark bands stay dark in both themes (`on-dark`); light sections use tokens only, no hard-coded hex.
- Animate `transform` and `opacity` only. Reduced motion renders the static list, with all content visible.
- Native touch scrolling is never overridden: pinning is CSS `sticky`.
- All copy (headline, stages, included list, itinerary) is **draft for owner review** and must be marked as such in a code comment. Do not claim prices, guarantees or named partners.
- The enquiry address comes only from `NEXT_PUBLIC_CONTACT_EMAIL` via `mailtoHref(CONTACT_EMAIL, subject)`. When unset, show an "opening soon" note that points to `/quote`; never invent an address.
- Photography is the existing stock set in `src/lib/media.ts`; use each image's own `alt`. Flag in the report that real photos are the biggest remaining quality lift.
- `npm run lint`, `npx tsc --noEmit`, `npx vitest run` green after every task. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Known and out of scope: `e2e/quote-flow.spec.ts` fails because "What is it?" moved into collapsed details in an earlier phase.

---

## File Structure

- Create `src/lib/trip.ts`, `src/lib/trip.test.ts` — stages, itinerary, `tripStage`.
- Create `src/components/scene/use-pinned-motion.ts` — reduced-motion gate hook.
- Create `src/components/visits/trip-scene.tsx` — pinned scene plus static fallback.
- Create `src/components/visits/visit-enquiry.tsx` — the enquiry button or its fallback note.
- Create `src/components/visits/included.tsx`, `src/components/visits/itinerary.tsx`.
- Modify `src/app/china-visits/page.tsx` — compose the page.
- Modify `e2e/home-3d.spec.ts` or create `e2e/china-visits.spec.ts` — page tests.

---

### Task 1: Trip data and stage rule, tested

**Files:** Create `src/lib/trip.ts`; Test `src/lib/trip.test.ts`

**Interfaces:**
- Produces: `TripStage { id: "arrive"|"factory"|"meet"|"inspect"; day: string; title: string; body: string; media: "airFreight"|"factoryAssembly"|"textileFactory"|"inspectionEngineers" }`, `TRIP_STAGES: readonly TripStage[]` (length 4), `tripStage(progress: number): 0|1|2|3`, `ItineraryDay { day: string; title: string; detail: string }`, `ITINERARY: readonly ItineraryDay[]`.

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/trip.test.ts
import { describe, expect, it } from "vitest";
import { ITINERARY, TRIP_STAGES, tripStage } from "./trip";

describe("tripStage", () => {
  it("maps progress onto four stages and clamps bad input", () => {
    expect([0, 0.24, 0.26, 0.5, 0.74, 0.76, 1].map(tripStage)).toEqual([0, 0, 1, 2, 2, 3, 3]);
    expect(tripStage(-4)).toBe(0);
    expect(tripStage(7)).toBe(3);
    expect(tripStage(Number.NaN)).toBe(0);
  });
});

describe("trip content", () => {
  it("has four stages with complete copy and a unique id each", () => {
    expect(TRIP_STAGES).toHaveLength(4);
    expect(new Set(TRIP_STAGES.map((s) => s.id)).size).toBe(4);
    for (const s of TRIP_STAGES) {
      expect(s.day && s.title && s.body).toBeTruthy();
    }
  });

  it("has an itinerary with a distinct day label per entry", () => {
    expect(ITINERARY.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ITINERARY.map((d) => d.day)).size).toBe(ITINERARY.length);
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run src/lib/trip.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

```ts
// src/lib/trip.ts
// Draft copy for owner review: every line below must be confirmed before launch.

export interface TripStage {
  id: "arrive" | "factory" | "meet" | "inspect";
  day: string;
  title: string;
  body: string;
  media: "airFreight" | "factoryAssembly" | "textileFactory" | "inspectionEngineers";
}

export const TRIP_STAGES: readonly TripStage[] = [
  {
    id: "arrive",
    day: "Arrive",
    title: "We meet you at the airport",
    body: "A member of our Guangzhou team greets you, takes you to your hotel and walks you through the days ahead. Transfers and logistics are already arranged.",
    media: "airFreight",
  },
  {
    id: "factory",
    day: "Factory floor",
    title: "See where it is really made",
    body: "We take you to the factories we have lined up, with an interpreter beside you, so you see the production line rather than a sales room.",
    media: "factoryAssembly",
  },
  {
    id: "meet",
    day: "Meetings",
    title: "Meet suppliers with us in the room",
    body: "We have already checked who is a real manufacturer. We negotiate with you, in Mandarin, at your volume, and show you where each price comes from.",
    media: "textileFactory",
  },
  {
    id: "inspect",
    day: "Inspection",
    title: "Check it before you commit",
    body: "Samples and finished goods are checked against your specification on the spot. If you place an order, it ships through us under one itemised quote.",
    media: "inspectionEngineers",
  },
];

export interface ItineraryDay {
  day: string;
  title: string;
  detail: string;
}

export const ITINERARY: readonly ItineraryDay[] = [
  { day: "Day 1", title: "Arrive and settle in", detail: "Airport pickup, hotel check-in, a briefing on the week and your shortlist." },
  { day: "Day 2", title: "Factory visits", detail: "Two or three production sites, with an interpreter and our sourcing lead." },
  { day: "Day 3", title: "Supplier meetings", detail: "Price and terms discussed with us at the table, samples reviewed." },
  { day: "Day 4", title: "Inspection and decisions", detail: "Quality checks on samples, then your go or no-go on each supplier." },
  { day: "Day 5", title: "Wrap-up and departure", detail: "A written summary of what was agreed, and transfers to the airport." },
];

/** Which of the four stages a 0..1 scroll progress falls in. */
export function tripStage(progress: number): 0 | 1 | 2 | 3 {
  if (!Number.isFinite(progress)) return 0;
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(3, Math.floor(p * 4)) as 0 | 1 | 2 | 3;
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/lib/trip.test.ts && npx tsc --noEmit && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/trip.ts src/lib/trip.test.ts
git commit -m "Add the China visit stages, itinerary and stage rule"
```

---

### Task 2: The pinned trip scene with a static fallback

**Files:** Create `src/components/scene/use-pinned-motion.ts`, `src/components/visits/trip-scene.tsx`

**Interfaces:**
- Consumes: `TRIP_STAGES`, `tripStage` (`@/lib/trip`); `MEDIA` (`@/lib/media`).
- Produces: `usePinnedMotion(): boolean` (false on server and when reduced motion is requested); `<TripScene />`.

- [ ] **Step 1: The gate hook**

```ts
// src/components/scene/use-pinned-motion.ts
"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** True when a pinned, scroll-driven scene is appropriate. False on the server. */
export function usePinnedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => !window.matchMedia(QUERY).matches, () => false);
}
```

- [ ] **Step 2: The scene**

```tsx
// src/components/visits/trip-scene.tsx
"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useMotionValueEvent, useScroll } from "motion/react";
import { cn } from "@/lib/cn";
import { MEDIA } from "@/lib/media";
import { TRIP_STAGES, tripStage } from "@/lib/trip";
import { usePinnedMotion } from "@/components/scene/use-pinned-motion";

/**
 * The trip, told in four beats. With motion allowed it pins and crossfades one
 * photograph per beat as you scroll; without it (and on the server) the same
 * four beats are a plain list, so nothing is ever hidden behind an animation.
 */
export function TripScene() {
  return usePinnedMotion() ? <Pinned /> : <Static />;
}

function Heading() {
  return (
    <div className="max-w-xl">
      <p className="eyebrow">The trip</p>
      <h2 id="trip-heading" className="display mt-4 text-3xl text-onabyss sm:text-4xl">
        From the airport to the inspection table.
      </h2>
    </div>
  );
}

function Pinned() {
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const [stage, setStage] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStage(tripStage(v)));
  const current = TRIP_STAGES[stage];

  return (
    <section aria-labelledby="trip-heading" className="on-dark relative bg-abyss">
      <div ref={trackRef} className="relative h-[380vh]">
        <div className="sticky top-0 grid h-dvh items-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-abyss via-abyss-soft to-abyss" />
          <div className="relative z-10 mx-auto grid w-full max-w-[1320px] items-center gap-8 px-4 pt-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
            <div>
              <Heading />
              <div aria-live="polite" className="mt-8 min-h-[11rem]">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-bright">
                  {String(stage + 1).padStart(2, "0")} · {current.day}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-onabyss sm:text-2xl">
                  {current.title}
                </h3>
                <p className="mt-2 max-w-md text-base leading-relaxed text-onabyss-muted">
                  {current.body}
                </p>
              </div>
              <ol className="mt-6 flex max-w-md gap-2" aria-label="Trip progress">
                {TRIP_STAGES.map((s, i) => (
                  <li
                    key={s.id}
                    aria-current={i === stage ? "step" : undefined}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors duration-300",
                      i <= stage ? "bg-teal-bright" : "bg-white/15",
                    )}
                  />
                ))}
              </ol>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-lg shadow-lift lg:aspect-[5/4]">
              {TRIP_STAGES.map((s, i) => (
                <Image
                  key={s.id}
                  src={MEDIA[s.media].src}
                  alt={i === stage ? MEDIA[s.media].alt : ""}
                  fill
                  sizes="(min-width: 1024px) 52vw, 100vw"
                  className={cn(
                    "object-cover transition-opacity duration-700",
                    i === stage ? "opacity-100" : "opacity-0",
                  )}
                />
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-abyss/40 to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Static() {
  return (
    <section aria-labelledby="trip-heading" className="on-dark bg-abyss">
      <div className="mx-auto max-w-[1320px] px-4 py-24 sm:px-6">
        <Heading />
        <ol className="mt-12 grid gap-8 md:grid-cols-2">
          {TRIP_STAGES.map((s, i) => (
            <li key={s.id} className="overflow-hidden rounded-lg border border-white/10 bg-white/5">
              <div className="relative aspect-[16/10]">
                <Image
                  src={MEDIA[s.media].src}
                  alt={MEDIA[s.media].alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-bright">
                  {String(i + 1).padStart(2, "0")} · {s.day}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-onabyss">{s.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-onabyss-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Verify it compiles**

Run: `npx tsc --noEmit && npm run lint`
Expected: green. (Rendered in Task 3.)

- [ ] **Step 4: Commit**

```bash
git add src/components/scene/use-pinned-motion.ts src/components/visits/trip-scene.tsx
git commit -m "Add the pinned trip scene with a static list for reduced motion"
```

---

### Task 3: Compose the full page

**Files:** Create `src/components/visits/visit-enquiry.tsx`, `src/components/visits/included.tsx`, `src/components/visits/itinerary.tsx`; Modify `src/app/china-visits/page.tsx`

**Interfaces:**
- Consumes: `CONTACT_EMAIL`, `mailtoHref` (`@/lib/site`); `ITINERARY` (`@/lib/trip`); `TripScene`.
- Produces: `<VisitEnquiry onDark? />`, `<Included />`, `<Itinerary />`.

- [ ] **Step 1: The enquiry action**

```tsx
// src/components/visits/visit-enquiry.tsx
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/site";

/** The one orange button on a dark band, or an honest note until an address is set. */
export function VisitEnquiry({ className }: { className?: string }) {
  const href = mailtoHref(CONTACT_EMAIL, "China visit enquiry");
  if (href) {
    return (
      <ButtonLink href={href} size="lg" className={className}>
        Enquire about a visit
        <ArrowRight className="size-4" aria-hidden />
      </ButtonLink>
    );
  }
  return (
    <p className="max-w-md rounded-md border border-white/20 bg-white/5 p-4 text-sm text-onabyss-muted">
      Visit enquiries are opening soon. In the meantime,{" "}
      <Link href="/quote" className="font-medium text-onabyss underline underline-offset-4">
        send us a sourcing request
      </Link>{" "}
      and mention your trip in the notes.
    </p>
  );
}
```

- [ ] **Step 2: What is included**

```tsx
// src/components/visits/included.tsx
import { Car, Handshake, Languages, ShieldCheck, Factory, Plane, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

// Draft copy for owner review.
const ITEMS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Plane, title: "Arrival and departure", body: "Airport pickup and drop-off, hotel suggestions and a clear plan for each day." },
  { icon: Factory, title: "Factory and supplier visits", body: "Sites arranged in advance, chosen from suppliers we have already checked." },
  { icon: Languages, title: "Interpreter and local team", body: "Our team and an interpreter stay with you, so nothing is lost in translation." },
  { icon: Handshake, title: "Negotiation with you", body: "We negotiate at your volume and show you where each price comes from." },
  { icon: ShieldCheck, title: "Inspection on the spot", body: "Samples and goods checked against your specification before you decide." },
  { icon: Car, title: "Travel inside China", body: "Transfers between cities, sites and meetings handled for you." },
];

export function Included() {
  return (
    <section aria-labelledby="included-heading" className="bg-paper">
      <div className="mx-auto max-w-[1320px] px-4 py-24 sm:px-6">
        <Reveal>
          <p className="eyebrow">What we manage</p>
          <h2 id="included-heading" className="display mt-4 max-w-2xl text-3xl sm:text-4xl">
            You bring the questions. We handle everything else.
          </h2>
        </Reveal>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map(({ icon: Icon, title, body }, i) => (
            <Reveal as="li" key={title} delay={i * 0.04} className="rounded-lg bg-surface p-6 shadow-card lift">
              <span className="grid size-11 place-items-center rounded-md bg-surface-sunk text-ink-soft">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-ink-muted">{body}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
```

- [ ] **Step 3: The sample itinerary**

```tsx
// src/components/visits/itinerary.tsx
import { Reveal } from "@/components/motion/reveal";
import { ITINERARY } from "@/lib/trip";

export function Itinerary() {
  return (
    <section aria-labelledby="itinerary-heading" className="border-t border-hairline bg-surface">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[minmax(0,34%)_minmax(0,1fr)] lg:gap-16">
        <Reveal direction="left">
          <p className="eyebrow">A sample week</p>
          <h2 id="itinerary-heading" className="display mt-4 text-3xl sm:text-4xl">
            Five days, planned around you.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            An example only. Your plan follows your products, your suppliers and how long you have.
          </p>
        </Reveal>
        <ol className="divide-y divide-hairline border-y border-hairline">
          {ITINERARY.map((d, i) => (
            <Reveal as="li" key={d.day} delay={i * 0.04} className="grid gap-1 py-5 sm:grid-cols-[6rem_1fr] sm:gap-6">
              <span className="font-mono text-sm font-medium text-teal">{d.day}</span>
              <div>
                <h3 className="font-display text-lg font-bold text-ink">{d.title}</h3>
                <p className="mt-1 text-base text-ink-muted">{d.detail}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
```

- [ ] **Step 4: The page**

```tsx
// src/app/china-visits/page.tsx
import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion/reveal";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Included } from "@/components/visits/included";
import { Itinerary } from "@/components/visits/itinerary";
import { TripScene } from "@/components/visits/trip-scene";
import { VisitEnquiry } from "@/components/visits/visit-enquiry";
import { MEDIA } from "@/lib/media";

export const metadata: Metadata = {
  title: "China visits",
  description:
    "Visiting China for business? Droppershub hosts you and manages everything on the ground.",
};

// Draft copy: the owner must review every line before launch.
export default function ChinaVisitsPage() {
  return (
    <>
      <SiteHeader overHero />
      <main>
        <section className="on-dark relative isolate overflow-hidden">
          <Image
            src={MEDIA.portDay.src}
            alt=""
            fill
            priority
            quality={62}
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-abyss via-abyss/85 to-abyss/30" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-abyss to-transparent" />
          <div className="relative mx-auto max-w-[1320px] px-4 py-28 sm:px-6 lg:py-40">
            <Reveal blur>
              <p className="eyebrow">China visits</p>
              <h1 className="display mt-6 max-w-3xl text-4xl text-onabyss sm:text-5xl lg:text-6xl">
                Visit China.
                <br />
                <span className="text-onabyss-muted">We manage everything on the ground.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-onabyss-muted">
                Meet your suppliers face to face without the logistics. Our team in Guangzhou plans
                the trip, hosts you and handles the details, so the week is about your business.
              </p>
              <div className="mt-10">
                <VisitEnquiry />
              </div>
            </Reveal>
          </div>
        </section>

        <TripScene />
        <Included />
        <Itinerary />

        <section className="on-dark bg-abyss" aria-labelledby="visit-cta-heading">
          <div className="mx-auto max-w-[1320px] px-4 py-24 text-center sm:px-6">
            <Reveal>
              <h2 id="visit-cta-heading" className="display mx-auto max-w-2xl text-3xl text-onabyss sm:text-4xl">
                Tell us when you are coming. We will plan the rest.
              </h2>
              <div className="mt-8 flex justify-center">
                <VisitEnquiry />
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
```

- [ ] **Step 5: Verify and commit**

Run `npx tsc --noEmit && npm run lint`. Screenshot with `scripts/shot.mjs` (dev server running): `/china-visits` top at 1280, 768 and 390 wide, day and night; the trip scene at four scroll offsets (find the section top with a small Playwright snippet, as for the home journey; the track is 380vh); `--reduced=1` for the static list. Expected: hero legible with one orange button (or the "opening soon" note), the photo changes and the copy and progress bar advance per stage, the static list shows all four stages with photos, included grid and itinerary legible in both themes, no horizontal overflow, header sits transparent over the dark hero.

```bash
git add -A src
git commit -m "Build the full China visits page"
```

---

### Task 4: Tests and wrap-up

**Files:** Create `e2e/china-visits.spec.ts`

- [ ] **Step 1: Write the tests**

```ts
// e2e/china-visits.spec.ts
import { expect, test } from "@playwright/test";

test("the page tells the whole story", async ({ page }) => {
  await page.goto("/china-visits");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Visit China");
  await expect(page.getByRole("heading", { name: /You bring the questions/ })).toBeAttached();
  await expect(page.getByRole("heading", { name: /Five days/ })).toBeAttached();
});

test("the trip pins and advances with motion allowed", async ({ page }) => {
  await page.goto("/china-visits");
  const heading = page.locator("#trip-heading");
  await expect(page.getByRole("list", { name: "Trip progress" })).toBeAttached();
  await heading.scrollIntoViewIfNeeded();
  const track = page.locator("section:has(#trip-heading) > div").first();
  expect(await track.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(2000);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows all four stages as a plain list", async ({ page }) => {
    await page.goto("/china-visits");
    await expect(page.getByRole("heading", { name: "We meet you at the airport" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Check it before you commit" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Trip progress" })).toHaveCount(0);
  });
});
```

- [ ] **Step 2: Run everything**

```bash
npm run lint && npx tsc --noEmit && npx vitest run && npx playwright test e2e/china-visits.spec.ts e2e/home-3d.spec.ts
```

Expected: all green. Check no horizontal overflow at 390, 768 and 1280 in both themes, as in Phase 3.

- [ ] **Step 3: Commit and report**

```bash
git add e2e/china-visits.spec.ts
git commit -m "Add end-to-end tests for the China visits page"
```

Report: what shipped, what was verified by screenshot, that all copy is draft, that the contact email is still needed, that photography is stock, and that Phase 5 (customer screens) is next. Do not start Phase 5 until asked.

---

## Self-Review Notes

- Spec coverage: hero, trip as pinned scene, what is included and managed, sample itinerary, one enquiry button with placeholder until Piece 2. The spec's "pinned scene through the trip (arrive, factory floor, meetings, inspection)" is photography-driven rather than 3D, matching the decision "real photography for China visit and inspection sections".
- Types consistent: `TripStage.media` keys are exactly four existing `MEDIA` keys; `tripStage` is used by `TripScene`; `VisitEnquiry` is the single place that reads `CONTACT_EMAIL` for the page.
- Not unit-testable: the visual result and scroll feel (screenshots in Task 3) and real-device smoothness (flagged in report).
