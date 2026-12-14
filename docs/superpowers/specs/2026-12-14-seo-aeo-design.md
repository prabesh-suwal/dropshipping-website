# SEO and AEO — Design

Date: 2026-12-14
Branch: `feat/seo-aeo`
Site: https://droppershub.com

## Goal

Make Droppershub discoverable by search engines (SEO) and quotable by answer
engines and LLM assistants (AEO): correct crawl rules, complete metadata,
structured data that matches the visible page, and plain-text summaries aimed
at AI crawlers.

## Non-goals

- No new marketing pages, blog or content programme.
- No analytics, Search Console or Bing verification (needs the owner's accounts).
- No ratings, reviews, prices, street address or social profiles in markup —
  anything not already true and visible on the site.
- No change to the visual design.

## Baseline (what exists today)

- Root `metadata` has a title template and description only.
- Public pages (`/`, `/how-it-works`, `/china-visits`, `/quote`, `/track`) each
  set a title and description. No canonicals, Open Graph, Twitter cards, icons,
  `robots`, sitemap or JSON-LD.
- The FAQ (six Q&A pairs) lives inside the client component
  `src/components/home/faq.tsx`; the five process stages are an inline constant
  in `src/app/how-it-works/page.tsx`.
- Private or per-customer routes: `/admin/*`, `/api/*`, `/quote/[ref]`, `/track`.
- `China visits` copy carries a "draft, owner must review" comment.

## Design

### 1. Site URL and shared module — `src/lib/seo/`

- `SITE_URL` from `process.env.SITE_URL`, default `https://droppershub.com`,
  trailing slash stripped. Documented in `.env.example`.
- `site.ts`: `SITE_URL`, `SITE_NAME` ("Droppershub"), default description,
  `absoluteUrl(path)`.
- `metadata.ts`: `pageMetadata({ title, description, path })` returning a
  `Metadata` with `alternates.canonical`, `openGraph` and `twitter` filled in,
  so each page declares three values rather than repeating the boilerplate.
- `jsonld.ts`: pure builders returning plain objects — `organization()`,
  `website()`, `service()`, `faqPage(items)`, `howTo(steps)`.
- `<JsonLd data={...} />` server component rendering
  `<script type="application/ld+json">` with every `<` in the serialised JSON
  replaced by the escape `\u003c`, so content can never close the script tag.

### 2. Metadata and images

- Root layout: `metadataBase`, default Open Graph (`type: website`,
  `siteName`, `locale: en`) and `twitter: summary_large_image`.
- Each public page uses `pageMetadata()`.
- `src/app/opengraph-image.tsx` — generated 1200×630 card (wordmark, tagline,
  brand colours), with `opengraph-image.alt.txt`. Reused for Twitter via
  `twitter-image.tsx` re-export.
- `src/app/icon.svg` (logo mark) and `src/app/apple-icon.tsx`.

### 3. Crawl control

- `src/app/robots.ts`: `*` allowed on `/`, disallowed on `/admin`, `/api`,
  `/quote/`, `/track`. Explicit allow groups for `GPTBot`, `OAI-SearchBot`,
  `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`,
  `Google-Extended`, with the same disallows. `sitemap` points to
  `${SITE_URL}/sitemap.xml`.
- `src/app/sitemap.ts`: `/`, `/how-it-works`, `/china-visits`, `/quote`.
  `/track` and anything under `/admin`, `/api`, `/quote/[ref]` excluded.
- Private routes export `robots: { index: false, follow: false }` in their
  metadata: `/admin` (all pages, via `admin` layout or each page),
  `/quote/[ref]`, `/track`. This holds even where robots.txt is ignored.

### 4. Content as a single source of truth — `src/content/`

- `faq.ts` exports `FAQS` (moved verbatim from `faq.tsx`).
- `process.ts` exports `STAGES` (moved verbatim from the how-it-works page).
- The components import from there; the JSON-LD builders and the llms files
  read the same arrays. Visible text and markup cannot diverge.
- No copy changes in this step.

### 5. Structured data placement

| Page | Schema |
|---|---|
| every page (root layout) | `Organization`, `WebSite` |
| `/` | `Service` (provider = Organization, `areaServed` worldwide), `FAQPage` |
| `/how-it-works` | `HowTo` (steps from `STAGES`) |
| `/china-visits`, `/quote` | none beyond the root pair |

`Organization` includes `name`, `url`, `logo` (absolute URL of the icon) and,
only when `NEXT_PUBLIC_CONTACT_EMAIL` is set, `email`. No `sameAs`, address or
rating.

### 6. AEO

- **FAQ answers server-rendered.** `faq.tsx` stays a client component for the
  accordion, but answer text must be present in the initial HTML. Implementation
  decision for the plan: keep panels mounted and hide with CSS/`hidden`
  rather than conditionally rendering, so crawlers and no-JS readers get the text.
  Animation and `aria-expanded` behaviour unchanged.
- **`/llms.txt`** (route handler, `text/plain; charset=utf-8`): H1 name,
  one-paragraph summary, then link lists for key pages, in the llms.txt format.
- **`/llms-full.txt`**: the summary, the process stages, what a quote includes,
  the full FAQ and supported marketplaces, as markdown, generated from
  `src/content/`. `/china-visits` content is **excluded** until the owner has
  reviewed that draft copy.
- Neither file is in the sitemap (it lists HTML pages only).
- **Direct-answer openings.** Light copy edit only where the first paragraph of
  `/` hero subcopy and `/how-it-works` does not already state, in one or two
  sentences, what Droppershub is and does. Edits are shown in the plan for
  review; no marketing claims are added.

### 7. Error handling and edge cases

- `SITE_URL` malformed → throw at module load in dev/build (fail loudly rather
  than emit broken canonicals).
- JSON-LD builders are pure and total: they take already-validated arrays and
  cannot return `undefined` fields (omit-if-absent).
- `llms*.txt` handlers are static (`force-static`) so they add no runtime cost.

### 8. Testing

- Vitest unit tests: `absoluteUrl`, `pageMetadata` (canonical and OG correct),
  each JSON-LD builder (shape, `FAQPage` count equals `FAQS.length`, `HowTo`
  step count equals `STAGES.length`, email only when set), `JsonLd` escaping,
  `robots()` (disallows and AI bots present), `sitemap()` (includes public,
  excludes private), llms text generation (contains every FAQ question, excludes
  china-visits).
- Playwright: for each public page assert canonical, `og:title`, `og:image`,
  and that every `application/ld+json` block parses; assert `/quote/<ref>`,
  `/track` and `/admin` carry `noindex`; assert the FAQ answer text is in the
  raw HTML response (fetch without JS).
- Final: `npm run check`, `next build`, and a browser pass over the rendered
  `<head>` for `/`, `/how-it-works`, `/robots.txt`, `/sitemap.xml`,
  `/llms.txt`.

## Open items for the owner (not blocking)

- Review `/china-visits` draft copy; then it can join `llms-full.txt`.
- Set `NEXT_PUBLIC_CONTACT_EMAIL` to publish a contact point in `Organization`.
- After deploy: verify the property in Google Search Console and Bing
  Webmaster Tools and submit `sitemap.xml`; validate with Google's Rich Results
  Test.
