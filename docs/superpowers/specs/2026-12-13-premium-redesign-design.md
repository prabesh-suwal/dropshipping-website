# Droppershub — Premium Redesign (Piece 1)

Status: design approved in conversation, awaiting written-spec review.
Date: 2026-12-13

## 1. Goal

Make Droppershub look and feel premium, easy and trusted for B2B buyers. It
must not read as old, traditional or static. A buyer should always understand
what they can do and what to do next. The business also offers **China business
visits** (Droppershub hosts the buyer in China and manages everything on the
ground), which the site must present as an equal path to sourcing.

This is **Piece 1** of two:

1. **This spec:** the redesign (design system, themes, motion, 3D scenes, every
   existing screen, a new `/china-visits` page, and a placeholder enquiry).
2. **Piece 2 (separate spec, later):** the guided China-visit request wizard,
   its data model, confirmation and admin pricing/management.

Until Piece 2 ships, the "Plan a China visit" button leads to a short
enquiry (email or WhatsApp), so nothing on the site is a dead end.

## 2. Decisions made

| Topic | Decision |
|---|---|
| Overall direction | Refined hybrid: dark cinematic hero and bands, crisp modern light sections |
| Palette | Option C: navy and teal carry the brand; **orange is only the main-button colour** (and the focus ring) |
| Themes | **Both day and night**, following the system setting, with a header toggle that remembers the choice |
| Brand source | `droppershub-image.jpg` (navy `#123651`, teal `#2f9c9f`, cool mist `#f1f5f7`) |
| China visits | An **equal second path** on the home hero; own page `/china-visits` |
| Motion | **Showpiece storytelling** (scroll-driven scenes), with strict performance guards |
| 3D | **three.js** (full 3D), globe and shipment scenes, lazy-loaded |
| Imagery | Both: 3D/isometric brand scenes for hero and network; real photography for China visit and inspection sections |
| Type | **Manrope** (display and text) with IBM Plex Mono for references and figures. *Assumed: the user did not pick; change if wanted* |

## 3. Foundation

### 3.1 Colour tokens

All colour is a CSS variable defined once in `src/app/globals.css`, with a day
set and a night set. Components reference tokens only. No hard-coded hex values
outside the token file and the 3D scenes.

| Token | Day | Night |
|---|---|---|
| `--bg` | `#f1f5f7` | `#071a2e` |
| `--surface` | `#ffffff` | `#0d2640` |
| `--raised` | `#e8f0f3` | `#123651` |
| `--ink` | `#123651` | `#e6f0f3` |
| `--muted` | `#51697a` | `#8fa8b5` |
| `--faint` (captions, meta) | `#546c7c` | `#869fb0` |
| `--line` | `#dde6ea` | white at 10% |
| `--teal` (brand/accent text and icons) | `#167378` | `#5ab5b5` |
| `--teal-wash` | `#dff1f2` | teal at 14% |
| `--navy-deep` (dark bands, hero) | `#0b2c4d` / `#071d36` | `#08233d` / `#051526` |
| `--action` (main button, focus ring) | `#e8721c` | `#e8721c` |

Status colours stay semantic: green for cleared/success (`#0b7a5f` day, `#4cc9a4` night), red for risk/error.

**Contrast adjustments made in Phase 1 (to meet WCAG AA):** day teal is `#167378` (the sampled brand teal `#2f9c9f` fails for small text); the main button uses a **navy label on the orange** (5.5:1) instead of white (3.1:1); faint text and the success green were darkened in day mode. A brighter `--teal-bright` (`#5ab5b5`) is used on the always-dark bands.
They are not accents.

Rules carried forward from the UX audit: one accent for action; at most one
main button per screen region; the page-level focus ring is the action colour.

### 3.2 Theme switching

- Default follows `prefers-color-scheme`. A sun/moon toggle in the header stores
  the visitor's choice in `localStorage`.
- A small inline script in the document head sets `data-theme` on `<html>`
  before first paint to prevent a wrong-theme flash.
- Dark bands (hero, journey) keep their dark look in both themes; in night mode
  the rest of the page joins them.
- Photography and 3D scenes read the theme (lighting and tint) so they sit
  correctly in both.

### 3.3 Typography

- Manrope for display and body, IBM Plex Mono for references, quantities and
  figures. Fonts are bundled through `next/font`, not fetched at runtime.
- Keep the existing ten-step type scale (12–64px) and three radii; retune weight
  and tracking for Manrope.

### 3.4 Surfaces

Hairline-first depth on light, subtle glass on dark, one shadow set, one focus
ring everywhere. Cards, fields, chips, buttons and the toggle are defined once
as shared components.

## 4. Motion

Three layers.

1. **Interface feedback (everywhere):** pressed and hover states, card lift,
   field glow, progress that glides between wizard steps, animated numbers. All
   under 400 ms. Every tap shows a response immediately.
2. **Page and section transitions:** short cross-fade and slide between pages;
   sections reveal on scroll (fade, rise, soft blur), staggered in reading
   order.
3. **Showpiece scenes (home and `/china-visits` only):**
   - Home hero: three.js globe in the brand style with glowing China-to-world
     route arcs, isometric containers and boxes, cursor or device-tilt
     response.
   - Home journey: a pinned scroll scene following a shipment factory, port,
     ocean, buyer, with copy changing beside it.
   - China visits: a pinned scene through the trip (arrive, factory floor,
     meetings, inspection).

The wizard, confirmation, track and admin screens get interface feedback only;
no heavy scenes.

### 4.1 Performance and safety guards (requirements)

- Three.js and scene code are **dynamically imported** and load only when a
  scene nears the viewport; they are never in the initial bundle.
- Rendering pauses when off-screen or when the tab is hidden; device pixel
  ratio is capped.
- Low-power or low-memory devices, no-WebGL browsers and anyone with
  `prefers-reduced-motion` get a **static image/SVG of the same scene**.
- Existing rules still hold: animate `transform` and `opacity`; no content
  hidden behind an animation that may not run; SMIL/JS motion honours reduced
  motion; native touch scrolling is never overridden.
- Smooth-scroll library: kept on desktop pointer devices only if it does not
  conflict with the pinned scenes; otherwise dropped in favour of native
  scrolling plus `motion` scroll hooks.

## 5. Pages

**Home (scroll order):** 1 hero with two equal paths (Source a product in
orange, Plan a China visit as the secondary); 2 trust strip (marketplaces plus
three hard numbers); 3 what we do (sourcing, inspection, freight, China
visits); 4 the journey (pinned 3D scene); 5 China visits teaser (real
photography); 6 a real quote sample animated line by line; 7 FAQ; 8 closing
with one orange button.

**`/china-visits` (new):** hero, the trip as a pinned scene, what is included
and managed, a sample itinerary, one button into the visit enquiry
(placeholder: email or WhatsApp until Piece 2).

**Quote wizard:** calm and focused; clearer stepper, gliding progress, live
summary panel, field-level help, success states. Keeps the existing structure
(essentials first, optional details collapsed).

**Confirmation:** a short celebratory moment (check draws in), the summary of
what was sent, what happens next with real dates, copy-reference.

**Track:** one field, instant feedback, a status timeline that animates to the
current step.

**How it works:** same story language as the home journey, lighter, no pinned
3D scene.

**Header and footer:** logo, links including China visits, theme toggle, one
neutral button; full mobile menu; tidy footer with trust line and contacts.

**Admin:** same tokens, day and night; quieter and denser; inbox gets status
filters and search; the request page keeps the single next-step panel. No 3D or
heavy motion.

## 6. Rollout (six phases, each independently shippable)

1. **Foundation:** tokens, themes and toggle, Manrope, restyled buttons,
   fields, cards, header, footer.
2. **Motion primitives:** shared reveal, hover and transition pieces; page
   transitions; reduced-motion handled in one place.
3. **Home:** new story order, three.js hero globe, pinned journey scene, with
   static fallbacks.
4. **`/china-visits`:** page, its scroll scene, placeholder enquiry.
5. **Customer screens:** wizard, confirmation, track, how-it-works.
6. **Admin:** tokens, day/night, inbox filters and search.

Each phase ends with its own commit and a check in the browser in both themes,
on phone and desktop, and with reduced motion.

## 7. Testing and acceptance

- Existing lint, type check and the 95 unit tests stay green after every phase.
- Visual check of every changed screen in day and night, at phone and desktop
  widths, and with reduced motion on.
- **Contrast:** body and control text meet WCAG AA in both themes (the teal on
  white uses the deeper shade).
- **Performance:** on the home page the three.js bundle is absent from the
  initial load; first paint and layout stability are measured before and after
  and must not regress meaningfully; a throttled mid-range phone profile is
  checked.
- **Fallbacks:** each scene is verified with WebGL disabled and with reduced
  motion, and renders its static version.
- **No flash:** loading with each stored theme shows no wrong-theme flash.

## 8. Risks

- **three.js weight and weak phones:** mitigated by the guards in 4.1. If phase
  3 runs long, ship it with the static scene first and add the 3D after.
- **Placeholder photography beside premium design:** the stock photos will look
  more out of place. Real photos of the Guangzhou team, factories and visits are
  the largest remaining quality lift.
- **Two themes double the visual-check surface:** mitigated by tokens-only
  colour and a theme-aware screenshot pass per phase.
- **Scope:** the visit wizard is deliberately excluded (Piece 2).

## 9. Open items needed from the owner

- A contact email or WhatsApp number for the visit enquiry placeholder.
- Real logo as SVG (the mark in `droppershub-image.jpg` can be traced).
- Real photography, when available.
- Confirmation or change of the assumed type choice (Manrope).

## 10. Out of scope

The China-visit wizard, data model, confirmation and admin pricing (Piece 2);
accounts, payments or a marketplace; copy rewrites beyond what the new layout
needs; localisation.
