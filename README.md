# HAMROCARGO

B2B China sourcing and cargo platform. A buyer sends a product link, photo or
video; we source it, inspect it and ship it, under one itemised quote.

**Phase 1 — what this is right now:** sourcing request capture. A customer
pastes a link or drops media, completes a three-step wizard, and the request
lands in an operations console where staff build and send an itemised
quotation. No accounts, no marketplace, no payments yet — see
[the design spec](docs/superpowers/specs/2026-12-01-hamrocargo-phase1-design.md)
for what is deliberately out of scope and why.

## Running it

```bash
npm install
cp .env.example .env     # then fill in ADMIN_PASSWORD and ADMIN_SESSION_SECRET
npm run db:up            # Postgres 17 in Docker, host port 5433
npm run db:migrate
npm run dev
```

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
