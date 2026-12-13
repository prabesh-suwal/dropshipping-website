# Droppershub

B2B China sourcing and cargo platform. A buyer sends a product link, photo or
video; we source it, inspect it and ship it, under one itemised quote.

**Phase 1 — what this is right now:** sourcing request capture. A customer
pastes a link or drops media, completes a three-step wizard, and the request
lands in an operations console where staff build and send an itemised
quotation. No accounts, no marketplace, no payments yet — see
[the design spec](docs/superpowers/specs/2026-12-01-droppershub-phase1-design.md)
for what is deliberately out of scope and why.

## Running it

```bash
npm install
cp .env.example .env     # then fill in DATABASE_URL, ADMIN_PASSWORD, ADMIN_SESSION_SECRET
npm run db:migrate
npm run dev
```

The database is the machine's own PostgreSQL (port 5432), not a container. Create
the role and database once:

```bash
sudo -u postgres psql -c "CREATE USER droppershub WITH PASSWORD '<password>'" \
                      -c "CREATE DATABASE droppershub OWNER droppershub"
```

Use that password in `DATABASE_URL`.

Generate the two admin secrets with `openssl rand -base64 32`. Without them
`/admin` tells you it is unconfigured rather than letting anyone in.

| Route | What it is |
|---|---|
| `/` | Landing page with the live-manifest hero |
| `/quote` | Three-step sourcing request wizard |
| `/quote/[ref]` | Confirmation and status timeline |
| `/track` | Look up a request by reference |
| `/how-it-works` | Process explanation |
| `/admin` | Operations console (password-gated) |

## Deployment

See [docs/deployment.md](docs/deployment.md) for the Ubuntu production
deployment: the app in Docker, PostgreSQL on the OS, Nginx + HTTPS, and how
uploads/volumes are handled.

## Checks

```bash
npm run check
```

Runs ESLint, `tsc --noEmit` and the Vitest unit suite (95 tests). The
end-to-end suite is separate because it needs a browser:

```bash
npm run test:e2e
```

Playwright reuses a dev server if one is already running, otherwise it starts
one. Chromium must be installed once with `npx playwright install chromium`.

## The visual layer

The homepage is a hybrid: light, readable pages with dark full-bleed sections
bracketing them. Cargo orange is the action colour everywhere; teal is used
*only* for live data — moving shipments, active lanes, the pulsing origin hub.
Two accents that never compete because they never mean the same thing.

- **`components/motion/`** — `Reveal`, `CountUp`, `Magnetic`, `ScrollProgress`,
  `SmoothScroll` (Lenis). Every one checks `prefers-reduced-motion` and has a
  static fallback.
- **`components/visuals/`** — the animated route artwork. Pure SVG and CSS
  keyframes, animating only `stroke-dashoffset` and `transform`, so it runs on
  the compositor and costs nothing while scrolling.
- **`components/home/`** — the page sections. `Capabilities` pins and scrolls
  horizontally on desktop and becomes a snap carousel on narrow screens;
  `Process` drives a sticky photograph from whichever step you are reading.

### Motion rules this codebase follows

- Animate `transform` and `opacity`. Nothing that triggers layout.
- `prefers-reduced-motion` is honoured everywhere, including **SMIL** —
  `<animateMotion>` is *not* covered by the global CSS rule, so travelling
  shipment dots live in `ShipmentDot`, which checks the preference in JS. This
  is easy to get wrong; check it if you add SVG motion.
- No content is hidden behind an animation that might not run. Reveals render
  in place when motion is reduced.
- Lenis is skipped entirely under reduced motion, and never drives touch —
  overriding native momentum makes phones feel broken.

### Measured on the production build (localhost, so no network latency)

| Metric | Value | Target |
|---|---|---|
| LCP (warm) | 188 ms | ≤ 2.5 s |
| FCP | 188 ms | — |
| CLS | 0 | ≤ 0.1 |
| JS transferred | 236 KB | — |
| Hero image | 295 KB | — |

These are local numbers, not field data. Measure again with real users on real
connections before treating them as the truth.

## How it fits together

- **`src/lib/sourcing/parse-link.ts`** — pure, network-free recognition of a
  pasted marketplace URL. Drives the homepage manifest. Heavily tested.
- **`src/lib/validation/request.ts`** — the Zod schemas. Imported by both the
  wizard and the route handler so a rule cannot drift between client and
  server.
- **`src/lib/uploads/sniff.ts`** — decides what an uploaded file is from its
  leading bytes. The declared MIME type and filename are never trusted.
- **`src/lib/uploads/storage.ts`** — `StorageAdapter` interface with a local
  disk implementation. Moving to S3/R2 is one new file.
- **`src/lib/draft.ts`** — the in-progress request in localStorage, so a buyer
  can wander off and come back.
- **`src/lib/quote-payload.ts`** — the string→number edges. Money is parsed
  digit-wise, never multiplied as a float.

## Notes for whoever picks this up

- **The photography is placeholder.** Eight Unsplash images stand in, used
  under a licence that permits commercial use; provenance for each is in
  `public/media/CREDITS.md`. Replace them with Droppershub's own Guangzhou
  warehouse, inspection bench and team — a real operation photographs better
  than any stock library, and buyers can tell. Same filenames, nothing else
  changes.
- **The trade-lane diagram is a schematic, not a map.** That is deliberate: a
  geographic world map would imply port-level coverage and live vessel
  positions we cannot back up. Swap it for a real map once there is lane data
  worth plotting.

- **References are random, not sequential.** `HC-2026-K4R9TQ`. They are the only
  credential on the public tracking page, so a counter would leak request
  volume and let anyone walk to another customer's request.
- **Uploads are served through an app route**, not from a public directory.
  Access is by capability — the key is a v4 UUID that is never listed. That
  route is where an authorisation check goes when accounts arrive.
- **Admin auth is one shared password** with an HMAC-signed session cookie.
  That is honest for an internal tool with a few staff; Phase 2 replaces this
  file rather than extending it.
- **Rate limiting is in-memory** and resets on deploy. It stops one client
  hammering the box; it is not a quota. Swap the Map for Redis behind the same
  `consume` signature when this runs on more than one instance.
- **`npm audit` reports a ReDoS in `effect`.** It arrives only through the
  Prisma CLI, which is a devDependency, so it is not in the deployed bundle.
  The suggested fix downgrades Prisma by seven minor versions; not worth it.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Prisma 6 +
PostgreSQL, Zod 4, Vitest, Playwright.
