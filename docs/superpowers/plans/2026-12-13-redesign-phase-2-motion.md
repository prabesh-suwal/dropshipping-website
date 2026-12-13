# Redesign Phase 2: Motion Primitives Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the whole site one shared motion vocabulary: central timing tokens, reduced motion handled in one place, a richer scroll reveal, a hover-lift utility, route-to-route page transitions, and smooth scrolling limited to desktop pointers.

**Architecture:** Timing and the "may we animate / smooth-scroll" decisions live in a pure, tested module (`src/lib/motion.ts`). A `MotionProvider` (`MotionConfig reducedMotion="user"`) wraps the app so every `motion` component respects the user's reduced-motion setting without each one re-checking. Page transitions use React 19.3's `<ViewTransition>` (works in the App Router with no config, per `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`) styled by CSS, which is neutralised for reduced motion.

**Tech Stack:** Next.js 16, React 19.3 (`ViewTransition`), `motion` 14 (`motion/react`), Lenis, Tailwind v4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-13-premium-redesign-design.md` (section 4 Motion, layers 1 and 2; section 4.1 guards; rollout phase 2)

## Global Constraints

- Interface feedback animations are **under 400 ms**; nothing may delay a tap's response.
- Animate `transform`, `opacity` and (sparingly) `filter` only. Nothing that triggers layout.
- `prefers-reduced-motion` is honoured everywhere: content renders in place and is never hidden behind an animation that may not run; view transitions are disabled; smooth-scroll is off.
- Native touch scrolling is never overridden. Smooth scroll (Lenis) runs only for a fine pointer (`(pointer: fine)`) and only without reduced motion.
- Phase 2 adds **no 3D and no pinned scenes** (Phase 3). It must not change layout, copy or behaviour of any page.
- `npm run lint`, `npx tsc --noEmit` and `npx vitest run` stay green after every task. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- If the dev server serves stale CSS, stop it, `rm -rf .next/cache .next/dev/cache`, and start it again.

---

## File Structure

- Create `src/lib/motion.ts` — `EASE_OUT`, `DURATION`, `STAGGER`, `canSmoothScroll()`.
- Create `src/lib/motion.test.ts` — unit tests.
- Create `src/components/motion/motion-provider.tsx` — `MotionConfig` wrapper.
- Modify `src/app/layout.tsx` — mount the provider and the page `ViewTransition`.
- Modify `src/components/motion/reveal.tsx` — use tokens, add `blur`, export `RevealItem`.
- Modify `src/components/motion/scroll-progress.tsx` — brand colour.
- Modify `src/components/motion/smooth-scroll.tsx` — gate with `canSmoothScroll`.
- Modify `src/app/globals.css` — `.lift` utility, view-transition CSS.
- Modify `src/components/home/capabilities.tsx` — apply `.lift` to cards.

---

### Task 1: Motion tokens and rules (pure, tested)

**Files:**
- Create: `src/lib/motion.ts`
- Test: `src/lib/motion.test.ts`

**Interfaces:**
- Produces: `EASE_OUT: readonly [0.2, 0.7, 0.3, 1]`, `DURATION: { fast: number; base: number; slow: number }` (seconds), `STAGGER: number`, `canSmoothScroll(env: { reducedMotion: boolean; finePointer: boolean }): boolean`.

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/motion.test.ts
import { describe, expect, it } from "vitest";
import { DURATION, EASE_OUT, STAGGER, canSmoothScroll } from "./motion";

describe("motion tokens", () => {
  it("keeps interface feedback under the 400 ms budget", () => {
    expect(DURATION.fast).toBeLessThan(0.4);
    expect(DURATION.base).toBeLessThanOrEqual(0.4);
  });

  it("orders the durations fast < base < slow", () => {
    expect(DURATION.fast).toBeLessThan(DURATION.base);
    expect(DURATION.base).toBeLessThan(DURATION.slow);
  });

  it("uses a four-point easing curve and a small stagger", () => {
    expect(EASE_OUT).toHaveLength(4);
    expect(STAGGER).toBeGreaterThan(0);
    expect(STAGGER).toBeLessThanOrEqual(0.12);
  });
});

describe("canSmoothScroll", () => {
  it("allows it only for a fine pointer without reduced motion", () => {
    expect(canSmoothScroll({ reducedMotion: false, finePointer: true })).toBe(true);
  });

  it("refuses when the visitor prefers reduced motion", () => {
    expect(canSmoothScroll({ reducedMotion: true, finePointer: true })).toBe(false);
  });

  it("refuses on touch devices, which have their own momentum", () => {
    expect(canSmoothScroll({ reducedMotion: false, finePointer: false })).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/motion.test.ts`
Expected: FAIL (cannot resolve `./motion`).

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/motion.ts
/** Ease-out with a fast start: arrivals feel quick and settle softly. */
export const EASE_OUT = [0.2, 0.7, 0.3, 1] as const;

/** Seconds. fast/base are for interface feedback and must stay under 400 ms. */
export const DURATION = { fast: 0.18, base: 0.4, slow: 0.7 } as const;

/** Gap between siblings when a group reveals in reading order. */
export const STAGGER = 0.08;

/**
 * Smooth scrolling hijacks the wheel, so it is only for a fine pointer, and
 * never for someone who asked for less motion. Touch keeps native momentum.
 */
export function canSmoothScroll(env: { reducedMotion: boolean; finePointer: boolean }): boolean {
  return env.finePointer && !env.reducedMotion;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/motion.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/motion.ts src/lib/motion.test.ts
git commit -m "Add motion timing tokens and the smooth-scroll rule"
```

---

### Task 2: One place for reduced motion, and a richer Reveal

**Files:**
- Create: `src/components/motion/motion-provider.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/components/motion/reveal.tsx`

**Interfaces:**
- Consumes: `EASE_OUT`, `DURATION`, `STAGGER` from `@/lib/motion`.
- Produces: `MotionProvider({ children })`; `Reveal` gains an optional `blur?: boolean` prop (existing props unchanged); new export `RevealItem({ children, className?, as? })` for use inside `RevealGroup`; `revealItem` variants are kept for existing imports.

- [ ] **Step 1: Create the provider**

```tsx
// src/components/motion/motion-provider.tsx
"use client";

import { MotionConfig } from "motion/react";

/**
 * Mounted once at the root. `reducedMotion="user"` makes every `motion`
 * component skip transform and layout animation when the visitor has asked
 * for less motion, so new components do not each have to remember to check.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
```

- [ ] **Step 2: Mount it in `layout.tsx`**

Add `import { MotionProvider } from "@/components/motion/motion-provider";` and wrap the body content:

```tsx
      <body>
        <MotionProvider>
          <SmoothScroll />
          <ScrollProgress />
          {children}
        </MotionProvider>
      </body>
```

- [ ] **Step 3: Update `reveal.tsx` to use the tokens and add `blur` and `RevealItem`**

At the top add `import { DURATION, EASE_OUT, STAGGER } from "@/lib/motion";`.

In `RevealProps` add `blur?: boolean;`, destructure `blur = false`, and replace the animated branch with:

```tsx
  return (
    <Component
      ref={ref}
      className={cn(className)}
      initial={{ opacity: 0, x: from.x, y: from.y, filter: blur ? "blur(6px)" : "blur(0px)" }}
      animate={inView ? { opacity: 1, x: 0, y: 0, filter: "blur(0px)" } : undefined}
      transition={{ duration: DURATION.slow, delay, ease: EASE_OUT }}
    >
      {children}
    </Component>
  );
```

Change `RevealGroup`'s default `stagger = 0.08` to `stagger = STAGGER`. Replace the exported `revealItem` and add a component:

```tsx
export const revealItem = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};

/** A child of RevealGroup that takes its turn in the stagger. */
export function RevealItem({
  children,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "li" | "article" | "span";
}) {
  const Component = MOTION_TAGS[as] as typeof motion.div;
  return (
    <Component className={className} variants={revealItem}>
      {children}
    </Component>
  );
}
```

(`reduced` users still get static content: `RevealGroup` already renders a plain `div` and `RevealItem`'s `variants` are inert outside a `motion` parent.)

- [ ] **Step 4: Verify**

Run `npx tsc --noEmit && npm run lint && npx vitest run`. Expected: green. In the browser load `/`: sections still fade and rise on scroll exactly as before (no layout change, no console errors).

- [ ] **Step 5: Commit**

```bash
git add src/components/motion src/app/layout.tsx
git commit -m "Centralise reduced motion and add a blur reveal and RevealItem"
```

---

### Task 3: Hover lift, brand scroll bar

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/components/home/capabilities.tsx`
- Modify: `src/components/motion/scroll-progress.tsx`

- [ ] **Step 1: Add the `.lift` utility**

In `globals.css`, inside the existing `@layer components { ... }` block that holds `.eyebrow`, add:

```css
  /* Cards that respond to a hover: a small rise and a deeper shadow. Only
     transform and box-shadow animate; the global reduced-motion rule already
     collapses the transition to nothing. */
  .lift {
    transition:
      transform 200ms cubic-bezier(0.2, 0.7, 0.3, 1),
      box-shadow 200ms cubic-bezier(0.2, 0.7, 0.3, 1);
  }
  @media (hover: hover) {
    .lift:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-lift);
    }
  }
```

- [ ] **Step 2: Use it on the capability cards**

In `capabilities.tsx`, add `lift` to the `<article data-capability-card className="group relative ...">` class string (after `shadow-card`).

- [ ] **Step 3: Brand the scroll bar**

In `scroll-progress.tsx` change `bg-ink` to `bg-teal`.

- [ ] **Step 4: Verify**

`npx tsc --noEmit && npm run lint`. In the browser on `/` (desktop): hovering a capability card lifts it 3px with a deeper shadow in under a quarter second, in both day and night; the top scroll bar is teal. On a touch/no-hover profile the lift does not apply.

- [ ] **Step 5: Commit**

```bash
git add src/app/globals.css src/components
git commit -m "Add the hover-lift utility and a teal scroll bar"
```

---

### Task 4: Page transitions

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`

- [ ] **Step 1: Wrap the page in a ViewTransition**

In `layout.tsx` add `import { ViewTransition } from "react";` and wrap `{children}` inside the provider:

```tsx
          <ViewTransition enter="page-in" exit="page-out" default="none">
            {children}
          </ViewTransition>
```

- [ ] **Step 2: Add the transition CSS** (append to `globals.css`, outside any layer)

```css
/* ---- Page transitions ----------------------------------------------
   A short crossfade with a 6px rise. The old page leaves faster than the
   new one arrives, so the two never compete. */
::view-transition-old(.page-out) {
  animation: 140ms cubic-bezier(0.4, 0, 1, 1) both page-fade reverse;
}
::view-transition-new(.page-in) {
  animation:
    220ms cubic-bezier(0.2, 0.7, 0.3, 1) 100ms both page-fade,
    320ms cubic-bezier(0.2, 0.7, 0.3, 1) 100ms both page-rise;
}

@keyframes page-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes page-rise {
  from {
    transform: translateY(6px);
  }
  to {
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

- [ ] **Step 3: Verify**

`npx tsc --noEmit && npm run lint`. In the browser click between `/`, `/track`, `/how-it-works` using the header links: each navigation crossfades with a slight rise (about a third of a second), with no blank flash and no console errors, in both themes. Browser back/forward also transition. Where the View Transitions API is unsupported the navigation simply happens without animation, which is the fallback. If a page flickers or the sticky header jumps, add `view-transition-name: none` to the header and report it rather than shipping the flicker.

- [ ] **Step 4: Commit**

```bash
git add src/app/layout.tsx src/app/globals.css
git commit -m "Add crossfade page transitions with a reduced-motion opt-out"
```

---

### Task 5: Smooth scroll for fine pointers only

**Files:**
- Modify: `src/components/motion/smooth-scroll.tsx`

**Interfaces:**
- Consumes: `canSmoothScroll` from `@/lib/motion`.

- [ ] **Step 1: Gate Lenis with the shared rule**

Replace the opening of the effect in `smooth-scroll.tsx`:

```tsx
import { canSmoothScroll } from "@/lib/motion";
```

and in the effect:

```tsx
  useEffect(() => {
    const allowed = canSmoothScroll({
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      finePointer: window.matchMedia("(pointer: fine)").matches,
    });
    if (!allowed) return;

    const lenis = new Lenis({
      duration: 0.8,
      easing: (t: number) => 1 - Math.pow(1 - t, 5),
      syncTouch: false,
    });
    // ... the existing requestAnimationFrame loop and cleanup stay unchanged
```

Update the doc comment to say it also skips touch devices.

- [ ] **Step 2: Verify**

`npx tsc --noEmit && npm run lint && npx vitest run`. In the browser on desktop `/`: wheel-scrolling still feels smooth and anchor links (`/#capabilities`) still scroll. In the browser's mobile emulation (touch, coarse pointer) scrolling is native: confirm `document.documentElement.classList.contains('lenis')` is `false`.

- [ ] **Step 3: Commit**

```bash
git add src/components/motion/smooth-scroll.tsx
git commit -m "Limit smooth scrolling to fine pointers using the shared rule"
```

---

### Task 6: Final verification and wrap-up

- [ ] **Step 1: Full checks**

Run: `npm run lint && npx tsc --noEmit && npx vitest run`
Expected: green; 108 tests (the 102 from before plus 6 new).

- [ ] **Step 2: Walk the site in both themes, desktop and 375px**

Check `/`, `/quote`, `/track`, `/how-it-works`, a confirmation page and `/admin`: reveals still play once, page transitions run on navigation, cards lift on hover (desktop only), no horizontal scroll, no console errors, no layout shift when a page transition runs.

- [ ] **Step 3: Reduced motion**

With reduced motion requested (browser devtools "Emulate CSS prefers-reduced-motion", or an OS setting), confirm: content appears in place without reveals, navigation does not animate, Lenis is not active, hover lift does not move. If the browser pane cannot emulate the preference, say so in the report rather than claiming it passed.

- [ ] **Step 4: Report**

Tell the owner what changed, what was and was not verified, and that Phase 3 (the home page 3D hero and journey scene) needs its own plan. Do not start Phase 3 until asked.

---

## Self-Review Notes

- Spec coverage: section 4 layer 1 (interface feedback: `.lift`, existing button press, existing wizard progress glide) and layer 2 (reveals, page transitions); section 4.1 (reduced motion in one place, smooth-scroll rule, native touch). Showpiece 3D scenes are Phase 3, deliberately absent.
- Types are consistent: `EASE_OUT`, `DURATION`, `STAGGER`, `canSmoothScroll` are defined in Task 1 and used unchanged in Tasks 2 and 5.
