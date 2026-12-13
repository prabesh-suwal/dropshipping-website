# Droppershub — Phase 1 Design

**Date:** 2026-12-01
**Status:** Approved
**Scope:** Phase 1 — sourcing request capture

## Purpose

Droppershub is a B2B China sourcing and cargo platform. A buyer anywhere in the
world should be able to go from "I want this product" to a verified, itemized
quotation without finding suppliers or freight forwarders themselves.

Phase 1 delivers exactly one business capability: **a customer pastes a product
link, photo, or video and requests a quote, and that request reaches the
sourcing team in a form they can act on.**

Everything else in the long-term blueprint — marketplace, accounts, payments,
live freight rates, multi-currency, i18n — is deliberately out of scope here.

## Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Build depth | Full-stack MVP | Real requests must land somewhere actionable |
| Visual direction | Light premium (navy/orange on near-white) | Matches reference; reads trustworthy for freight buyers |
| Signup gate | Guest + email | Maximum conversion on a first-time request |
| Data layer | Postgres + Prisma (Docker locally) | Production-shaped schema from day one |
| Flow shape | Hero capture → 3-step wizard | Low friction entry, full detail by the end |

## Flow

The homepage hero accepts **one** input: a marketplace link, a dropped image, or
a video. That single act creates a draft `SourcingRequest` and moves the user
into a three-step wizard:

1. **Products** — review the captured item; add more items; set quantity,
   variations, target price, notes per item.
2. **Destination & shipping** — destination country, shipping preference
   (express / air / sea / consolidated), timeline.
3. **Contact** — email, name, company, optional phone.

On submit the request is assigned a public reference (`HC-2026-0147`) and the
user lands on a confirmation page showing a status timeline. The draft survives
a page reload so an abandoned request can be resumed.

Rationale for the wizard over a single long form: 15+ fields on one screen is
what makes premium B2B sites feel cheap. Rationale over a cart-style sourcing
list: that is the correct end state once the Phase 2 marketplace exists, but it
is a lot of machinery for a phase with nothing to browse. The draft-request data
model reaches the cart-style UI later without a rewrite.

## Architecture

**Stack:** Next.js 15 (App Router, TypeScript), Tailwind v4 with brand tokens as
CSS variables, Prisma + Postgres, React Hook Form + Zod, Vitest + Playwright.

**Shared validation.** The Zod schemas in `src/lib/validation/` are the single
source of truth, imported by both the client form and the server route handler.
A rule cannot drift between the two.

### Data model

```
SourcingRequest
  id, ref (public, e.g. HC-2026-0147), status, contactEmail, contactName,
  company, phone, destinationCountry, shippingPreference, notes, timestamps
    └── RequestItem (many)
          sourceUrl, sourceMarketplace, title, description, quantity,
          targetPriceCents, variations
            └── Attachment (many)
                  kind (PHOTO|VIDEO), storageKey, mimeType, sizeBytes

Quotation
  requestId, status, currency, validUntil, notes
    └── QuoteLine (many)
          label, kind (PRODUCT|DOMESTIC_SHIPPING|INSPECTION|PACKAGING|
          FREIGHT|DUTIES|SERVICE_FEE|DISCOUNT), amountCents
```

`Quotation` and `QuoteLine` exist in Phase 1 so the itemized quote from the
blueprint has a home from day one. The remaining entities from the full
blueprint (suppliers, orders, payments, shipments, tracking events, warehouse
receipts, inspections, messages, reviews) are Phase 2+ — building them now
means maintaining schema nobody reads.

### Link parser

`src/lib/sourcing/parse-link.ts` is a pure, dependency-free module that detects
the marketplace (1688, Taobao, Tmall, Alibaba, AliExpress, JD, Pinduoduo) from a
pasted URL and extracts the item ID where the URL format exposes one. It makes
no network calls.

This is the only real logic in Phase 1 and it carries most of the premium
impression: paste a link and the hero immediately confirms it recognized the
source. Pure function, fully unit tested.

### Uploads

Attachments are validated twice: client-side on type and size, then server-side
by inspecting magic bytes rather than trusting the declared MIME type. Stored
filenames are randomized; the original name is never used on disk. Files are
served through an app route, never as static assets.

All file access goes through a `StorageAdapter` interface. Phase 1 ships
`LocalDiskStorage`; moving to S3/R2 is one new file implementing the same
interface.

Limits: images 10 MB (jpeg, png, webp), video 100 MB (mp4, webm, quicktime),
8 attachments per item.

### Admin

`/admin` is password-gated (single shared secret in env, constant-time compare,
httpOnly session cookie). It lists incoming requests with their attachments and
provides a quotation builder that sums the itemized lines. Deliberately plain —
it is an operations tool, not a storefront.

## Visual system

- Canvas near-white `#F7F8FA`, surfaces pure white
- Ink deep navy `#17263D` with a tinted scale down to muted
- Single accent cargo orange `#ED741B`, used sparingly — primary action only
- Typography: one family, tight display tracking, generous body line-height
- Depth from layered hairline borders and low-opacity navy shadows, never
  heavy drop shadows or glassmorphism
- Motion: short, eased, and only on state change

## Pages

| Route | Purpose |
|---|---|
| `/` | Premium landing with hero capture |
| `/quote` | Three-step request wizard |
| `/quote/[ref]` | Confirmation and status timeline |
| `/track` | Look up a request by reference |
| `/how-it-works` | Process explanation |
| `/admin` | Request inbox and quotation builder |

## Testing

- **Unit (Vitest):** link parser across all supported marketplaces and malformed
  input; Zod schemas accept valid and reject invalid payloads; quotation totals.
- **Integration:** request submission persists request, items, and attachments;
  upload rejects a file whose magic bytes contradict its declared type.
- **E2E (Playwright):** paste a link in the hero, complete all three steps,
  receive a reference, and find that reference on the tracking page.

## Out of scope for Phase 1

Marketplace browsing, customer accounts and dashboard, payments, live shipping
rate APIs, multi-currency, internationalization, supplier portal, mobile apps.
