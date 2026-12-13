# Redesign Phase 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-theme the whole site onto the navy/teal/orange token set with working day and night modes, a header theme toggle, Manrope typography and the brand wordmark, without changing any page structure.

**Architecture:** Every colour stays a CSS variable under the *existing* Tailwind token names (`paper`, `surface`, `ink`, `hairline`, ...), so all current components pick up the new palette with no markup change. Night mode overrides those same variables under `html[data-theme="dark"]`. A tiny inline script in `<head>` sets `data-theme` before first paint; a client `ThemeToggle` flips and persists it. Pure theme logic lives in `src/lib/theme.ts` and is unit-tested.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind v4 (`@theme`), `next/font/google`, Vitest, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-13-premium-redesign-design.md` (sections 3.1 to 3.4, rollout phase 1)

## Global Constraints

- Orange (`#e8721c`) is used **only** for the main button and the keyboard focus ring. Teal is the brand/accent colour for text, icons and highlights. Green and red remain status colours only.
- Day tokens: bg `#f1f5f7`, surface `#ffffff`, raised `#e8f0f3`, ink `#123651`, muted `#51697a`, line `#dde6ea`, teal `#1b8589`, teal-wash `#dff1f2`.
- Night tokens: bg `#071a2e`, surface `#0d2640`, raised `#123651`, ink `#e6f0f3`, muted `#8fa8b5`, line white at 10%, teal `#5ab5b5`, teal-wash teal at 14%.
- Fonts: Manrope for display and body, IBM Plex Mono for references and figures. Bundled via `next/font`, no runtime fetch. Type scale (12 to 64px) and the three radii are unchanged.
- Theme default follows `prefers-color-scheme`; a header sun/moon toggle stores an explicit choice in `localStorage` under the key `droppershub.theme`. The theme is applied before first paint (no flash).
- Dark bands (`.on-dark`, hero, closing banner) look the same in both themes.
- No page structure, copy or behaviour changes in this phase. Text must meet WCAG AA contrast in both themes.
- `npm run lint`, `npx tsc --noEmit` and `npx vitest run` stay green after every task. Commit message trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

---

## File Structure

- Create `src/lib/theme.ts` — pure theme helpers and the inline init script string.
- Create `src/lib/theme.test.ts` — unit tests for the helpers.
- Create `src/components/site/theme-toggle.tsx` — the sun/moon button.
- Modify `src/app/globals.css` — tokens (day and night), fonts mapping, shadows, focus ring, selection.
- Modify `src/app/layout.tsx` — Manrope, `data-theme` script, `suppressHydrationWarning`.
- Modify `src/components/site/header.tsx` — toggle in desktop bar and mobile menu.
- Modify `src/components/site/logo.tsx` and `src/components/site/footer.tsx` — brand wordmark and mark colours.
- Modify `src/components/ui/button.tsx` and `src/components/ui/field.tsx` — press/hover polish on the new tokens.
- Modify files found by the night-mode sweep (Task 4).

---

### Task 1: Theme logic (pure, tested)

**Files:**
- Create: `src/lib/theme.ts`
- Test: `src/lib/theme.test.ts`

**Interfaces:**
- Produces: `type Theme = "light" | "dark"`, `type ThemePreference = Theme | "system"`, `THEME_STORAGE_KEY: string`, `parsePreference(raw: string | null): ThemePreference`, `resolveTheme(pref: ThemePreference, systemDark: boolean): Theme`, `THEME_INIT_SCRIPT: string`.

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/theme.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: FAIL (cannot resolve `./theme`).

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/theme.ts
export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

export const THEME_STORAGE_KEY = "droppershub.theme";

export function parsePreference(raw: string | null): ThemePreference {
  return raw === "light" || raw === "dark" ? raw : "system";
}

export function resolveTheme(pref: ThemePreference, systemDark: boolean): Theme {
  if (pref === "light" || pref === "dark") return pref;
  return systemDark ? "dark" : "light";
}

/**
 * Runs in <head> before first paint so the page never flashes the wrong
 * theme. It must stay dependency-free and must never throw (storage can be
 * blocked), so it is a string, not an import.
 */
export const THEME_INIT_SCRIPT = `(function(){try{
var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
var d=window.matchMedia("(prefers-color-scheme: dark)").matches;
var t=(p==="light"||p==="dark")?p:(d?"dark":"light");
var e=document.documentElement;e.dataset.theme=t;e.style.colorScheme=t;
}catch(e){}})();`;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/theme.ts src/lib/theme.test.ts
git commit -m "Add theme resolution helpers and the pre-paint init script"
```

---

### Task 2: Tokens, Manrope and the head script

**Files:**
- Modify: `src/app/globals.css` (the `@theme` colour block, `@layer base`, shadows)
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: `THEME_INIT_SCRIPT` from `@/lib/theme`.
- Produces: token names `--color-teal`, `--color-teal-wash`; night overrides keyed on `html[data-theme="dark"]`; fonts `--font-manrope`.

- [ ] **Step 1: Replace the colour tokens in `globals.css`**

Replace the whole comment and the variables from `--color-paper` through `--color-hairline-strong`, and the `--color-cargo`, `--color-cleared`, `--color-flag` lines, with:

```css
  /* ---- Palette: navy + teal brand, one orange action ----------------
     Day values live here. Night overrides the SAME names under
     html[data-theme="dark"] below, so no component needs to know which
     theme it is in. Orange (cargo) marks the main button and keyboard
     focus and nothing else; teal is the brand accent for text, icons and
     highlights; green and red are status colours, not accents. */
  --color-paper: #f1f5f7;
  --color-surface: #ffffff;
  --color-surface-sunk: #e8f0f3;

  --color-ink: #123651;
  --color-ink-soft: #2d5068;
  --color-ink-muted: #51697a;
  --color-ink-faint: #7f95a3;

  --color-hairline: #dde6ea;
  --color-hairline-strong: #c7d4db;

  --color-teal: #1b8589;
  --color-teal-wash: #dff1f2;

  --color-cargo: #e8721c;
  --color-cargo-deep: #c45a0c;

  --color-cleared: #0e8a6d;
  --color-cleared-wash: #e4f4ee;

  --color-flag: #b4341f;
  --color-flag-wash: #fdeeeb;
```

Keep the "Dark cinematic sections" block, but change `--color-abyss: #0a1424;` to `#071d36`, `--color-abyss-soft` to `#0b2c4d`, `--color-deep` to `#123651`.

- [ ] **Step 2: Map both font roles to Manrope**

In the `/* ---- Type */` block replace the first two font lines:

```css
  --font-display: var(--font-manrope), ui-sans-serif, system-ui, sans-serif;
  --font-sans: var(--font-manrope), ui-sans-serif, system-ui, sans-serif;
```

(Leave `--font-mono` as is.)

- [ ] **Step 3: Add the night overrides after the `@theme { ... }` block**

```css
/* Night mode: the same token names, new values. Dark bands (.on-dark and the
   abyss colours) are dark in both themes, so they are not overridden. */
html[data-theme="dark"] {
  --color-paper: #071a2e;
  --color-surface: #0d2640;
  --color-surface-sunk: #123651;

  --color-ink: #e6f0f3;
  --color-ink-soft: #c3d3da;
  --color-ink-muted: #8fa8b5;
  --color-ink-faint: #6a8394;

  --color-hairline: rgba(255, 255, 255, 0.1);
  --color-hairline-strong: rgba(255, 255, 255, 0.18);

  --color-teal: #5ab5b5;
  --color-teal-wash: rgba(90, 181, 181, 0.14);

  --color-cleared: #4cc9a4;
  --color-cleared-wash: rgba(76, 201, 164, 0.14);

  --color-flag: #ff8a73;
  --color-flag-wash: rgba(255, 138, 115, 0.12);

  --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.3), 0 12px 32px -16px rgba(0, 0, 0, 0.6);
  --shadow-lift: 0 2px 4px rgba(0, 0, 0, 0.3), 0 20px 48px -20px rgba(0, 0, 0, 0.7);
}
```

- [ ] **Step 4: Update the day shadows to the navy tint**

In the `@theme` block change `--shadow-card` and `--shadow-lift` rgba base from `23, 38, 61` to `18, 54, 81`.

- [ ] **Step 5: Swap fonts and add the script in `layout.tsx`**

Replace the `Archivo` and `Instrument_Sans` imports/instances with one Manrope instance and update the `<html>`/`<body>`:

```tsx
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});
```

and the component:

```tsx
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${manrope.variable} ${plexMono.variable}`}>
```

Delete the now-unused `archivo` and `instrument` constants.

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit && npm run lint && npx vitest run`
Expected: all green.

Run the dev server (`preview_start` name `droppershub`, clearing `.next/cache` and `.next/dev/cache` first if styles look stale). Open `/`. Expected: cool mist background `#f1f5f7`, navy text, Manrope headings. In the console run `document.documentElement.dataset.theme = "dark"`; expected: the page turns navy with light text (dark bands unchanged). Reset with `dataset.theme = "light"`.

- [ ] **Step 7: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx
git commit -m "Re-theme onto the navy/teal tokens with night overrides and Manrope"
```

---

### Task 3: Theme toggle in the header

**Files:**
- Create: `src/components/site/theme-toggle.tsx`
- Modify: `src/components/site/header.tsx`

**Interfaces:**
- Consumes: `THEME_STORAGE_KEY`, `parsePreference`, `resolveTheme`, `type Theme` from `@/lib/theme`.
- Produces: `export function ThemeToggle({ className?: string, onDark?: boolean })`.

- [ ] **Step 1: Create the toggle**

```tsx
// src/components/site/theme-toggle.tsx
"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { THEME_STORAGE_KEY, parsePreference, resolveTheme, type Theme } from "@/lib/theme";

function readTheme(): Theme {
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  const stored = parsePreference(localStorage.getItem(THEME_STORAGE_KEY));
  return resolveTheme(stored, window.matchMedia("(prefers-color-scheme: dark)").matches);
}

/**
 * Switches day and night and remembers the choice. The icon is not rendered
 * until mount: the server cannot know the theme, and guessing would put the
 * wrong icon in the HTML.
 */
export function ThemeToggle({ className, onDark }: { className?: string; onDark?: boolean }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(readTheme());

    // With no saved choice, keep following the system as it changes.
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (parsePreference(localStorage.getItem(THEME_STORAGE_KEY)) !== "system") return;
      const next = resolveTheme("system", mq.matches);
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      setTheme(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function toggle() {
    const next: Theme = (theme ?? readTheme()) === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage blocked: the choice still applies for this visit.
    }
    setTheme(next);
  }

  const label = theme === "dark" ? "Switch to day mode" : "Switch to night mode";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full transition-colors",
        onDark
          ? "text-onabyss-muted hover:bg-white/10 hover:text-onabyss"
          : "text-ink-muted hover:bg-surface-sunk hover:text-ink",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun className="size-[18px]" aria-hidden />
      ) : theme === "light" ? (
        <Moon className="size-[18px]" aria-hidden />
      ) : (
        <span className="size-[18px]" aria-hidden />
      )}
    </button>
  );
}
```

- [ ] **Step 2: Put it in the header**

In `header.tsx` add `import { ThemeToggle } from "./theme-toggle";`. In the right-hand cluster, wrap the CTA and toggle so they sit together: replace the `<Magnetic ...>...</Magnetic>` block with

```tsx
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle onDark={dark} />
          <Magnetic strength={0.2}>
            {/* keep the existing neutral ButtonLink exactly as it is */}
          </Magnetic>
        </div>
```

(move the existing `ButtonLink` and its comment inside `Magnetic` unchanged). The mobile menu button stays after this cluster.

- [ ] **Step 3: Verify in the browser**

Run `npx tsc --noEmit && npm run lint`. Open `/` at desktop width: the moon icon sits left of "Request a quote". Click it: the page turns night, the icon becomes a sun, `localStorage["droppershub.theme"]` is `"dark"`. Reload: still night, with no light flash. At 375px width the header must still fit (logo, toggle, button, menu) with no horizontal scroll; if it does not fit, hide the CTA label below `sm` by showing "Quote" instead of "Request a quote".

- [ ] **Step 4: Commit**

```bash
git add src/components/site/theme-toggle.tsx src/components/site/header.tsx
git commit -m "Add the day/night toggle to the header"
```

---

### Task 4: Night-mode sweep

**Files:**
- Modify: every file the sweep below finds.

The tokens flip automatically, but some code assumes `ink` is dark and `paper`/`white` is light. Find and fix them.

- [ ] **Step 1: Find fixed-colour pairings that break in night mode**

Run:

```bash
grep -rnE "bg-ink[^-].*text-white|text-white.*bg-ink[^-]|bg-ink [^\"]*text-white" src --include=*.tsx
grep -rnE "bg-white|text-white|border-white|from-white|#fff|#[0-9a-fA-F]{3,6}" src --include=*.tsx | grep -v "on-dark\|onabyss\|abyss"
```

For every hit decide by context:
- `bg-ink ... text-white` (selected states in `process.tsx`, `faq.tsx`, `wizard.tsx`, step circles): change `text-white` to `text-paper`. In night `ink` is light and `paper` is dark, so the pair stays readable.
- `text-white` on a photo, an abyss/dark band, or the orange button: leave.
- Literal hex values in components (route/globe SVG gradients, hero radial glows): leave on dark bands; for any on a themed surface, replace with a token via `var(--color-...)`.

- [ ] **Step 2: Fix the colour-scheme-sensitive native controls**

In `globals.css` `@layer base`, add so scrollbars and form controls follow the theme:

```css
  html {
    color-scheme: light;
  }
  html[data-theme="dark"] {
    color-scheme: dark;
  }
```

- [ ] **Step 3: Check every screen in night mode**

Set night (`document.documentElement.dataset.theme = "dark"`) and look at: `/`, `/quote` (all 3 steps), `/track`, `/how-it-works`, a request confirmation page, `/admin/login`, and signed in `/admin` and a request page. Expected on each: no unreadable text, no white boxes, inputs and selects dark, status badges readable, the orange button still orange with white text, focus ring visible. Fix any offender with a token, not a new hex.

- [ ] **Step 4: Contrast check**

For body text (`ink` on `paper`) and muted text (`ink-muted` on `paper` and on `surface`) in both themes, compute the ratio (any WCAG contrast calculator, or run in the console):

```js
const lum=c=>{const[r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const ratio=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return ((x+.05)/(y+.05)).toFixed(2)};
ratio([0x51,0x69,0x7a],[0xf1,0xf5,0xf7]) // muted on day bg, needs >= 4.5
ratio([0x8f,0xa8,0xb5],[0x07,0x1a,0x2e]) // muted on night bg, needs >= 4.5
```

Expected: both at least 4.5. If `ink-muted` fails, darken it (day) or lighten it (night) until it passes; `ink-faint` is for placeholders and decorative text only and needs at least 3.

- [ ] **Step 5: Verify and commit**

Run `npx tsc --noEmit && npm run lint && npx vitest run`.

```bash
git add -A src
git commit -m "Fix fixed-colour pairings so every screen reads in night mode"
```

---

### Task 5: Brand wordmark, logo mark and control polish

**Files:**
- Modify: `src/components/site/logo.tsx`, `src/components/site/footer.tsx`
- Modify: `src/components/ui/button.tsx`, `src/components/ui/field.tsx`

- [ ] **Step 1: Brand colours in the logo**

In `logo.tsx`, change the top bar of `LogoMark` from orange to teal (orange is reserved for actions):

```tsx
      <rect x="9" y="4" width="12" height="4.25" rx="1.25" fill="var(--color-teal)" />
```

and update the doc comment ("picked out in brand teal"). In `Logo`, make the wordmark "Droppers" in ink and "hub" in teal:

```tsx
        Droppers
        <span className="font-semibold text-teal">hub</span>
```

(on dark bands keep `onabyss` for "Droppers" and use `text-teal` unchanged for "hub"; the night teal `#5ab5b5` reads well on dark).

- [ ] **Step 2: Footer wordmark**

In `footer.tsx` replace the inline wordmark spans with the same pattern: `Droppers<span className="font-semibold text-teal">hub</span>`.

- [ ] **Step 3: Button polish**

In `button.tsx` give every variant a quick, subtle response: in `BASE` replace `active:translate-y-px` with `active:translate-y-px active:scale-[0.99]` and add `hover:-translate-y-px` for `primary` only:

```ts
  primary:
    "bg-cargo text-white shadow-[0_1px_2px_rgba(196,90,12,.35),0_8px_20px_-10px_rgba(232,114,28,.7)] " +
    "hover:bg-cargo-deep hover:-translate-y-px",
```

(Keep `disabled:` styles. The 150 ms transition already covers transform.)

- [ ] **Step 4: Field focus on the new tokens**

In `field.tsx` the control already uses `focus:border-cargo`. Add a soft ring so focus is unmistakable in both themes: append `focus:ring-2 focus:ring-cargo/25` to `CONTROL`.

- [ ] **Step 5: Verify**

Run `npx tsc --noEmit && npm run lint`. In the browser, in both themes: the header and footer show "Droppers" in ink and "hub" in teal; the logo mark's top bar is teal; the main button lifts 1px on hover and presses on click; focusing a field shows an orange border with a faint ring.

- [ ] **Step 6: Commit**

```bash
git add src/components
git commit -m "Brand the wordmark in teal and polish button and field states"
```

---

### Task 6: Final verification and wrap-up

- [ ] **Step 1: Full checks**

Run: `npm run lint && npx tsc --noEmit && npx vitest run`
Expected: all green; 102 tests (the 95 existing plus 7 new).

- [ ] **Step 2: Theme-aware visual pass**

In the browser, for each of day and night, at desktop and 375px width, load `/`, `/quote`, `/track`, `/how-it-works`, `/admin/login`. Confirm: no horizontal scroll, no wrong-theme flash on reload (set the theme, reload, watch the first paint), reduced motion unaffected (`prefers-reduced-motion` emulation: no new animations beyond the existing 150 ms transitions).

- [ ] **Step 3: Report**

Tell the owner what changed, show the day and night home page, and list anything deferred to Phase 2 (motion primitives) or flagged during the sweep. Do not start Phase 2 until asked.

---

## Self-Review Notes

- Spec coverage: 3.1 tokens (Task 2), 3.2 switching and no-flash (Tasks 1 to 3), 3.3 typography (Task 2), 3.4 surfaces and shared components (Tasks 4 and 5). Motion, 3D, new pages and admin features belong to later phases and are deliberately not here.
- Types are consistent: `Theme`, `ThemePreference`, `THEME_STORAGE_KEY`, `parsePreference`, `resolveTheme`, `THEME_INIT_SCRIPT` are defined in Task 1 and used unchanged in Tasks 2 and 3.
