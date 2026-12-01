import { ButtonLink } from "@/components/ui/button";
import { HeroCapture } from "@/components/quote/hero-capture";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { MARKETPLACE_LABELS } from "@/lib/sourcing/parse-link";

/**
 * Numbered lines are used throughout this page on purpose: fulfilment really
 * is a sequence and freight documents really do number their lines. They carry
 * order, not decoration.
 */
const STEPS = [
  {
    title: "Send it",
    body: "A link from 1688, Taobao or Alibaba. A photo from a trade show. A video of the thing on someone else's shelf. Whatever you have.",
  },
  {
    title: "We source and quote",
    body: "We identify the manufacturer, check they are real, negotiate at volume, and come back with a price broken down line by line.",
  },
  {
    title: "You approve",
    body: "Nothing is bought until you say so. The quote states its assumptions, what it excludes, and how long it holds.",
  },
  {
    title: "Inspect and consolidate",
    body: "Goods arrive at our Guangzhou warehouse, get checked against your spec and photographed, then combine into one shipment.",
  },
  {
    title: "Ship and deliver",
    body: "Express, air or sea, with customs paperwork handled and tracking from the warehouse door to yours.",
  },
];

const QUOTE_LINES = [
  { label: "Product cost — 100 units", amount: "800.00" },
  { label: "China domestic shipping", amount: "30.00" },
  { label: "Quality inspection", amount: "25.00" },
  { label: "International freight (est.)", amount: "180.00" },
  { label: "HAMROCARGO service fee", amount: "65.00" },
];

const SOURCES = ["1688", "taobao", "tmall", "alibaba", "aliexpress", "jd", "pinduoduo"] as const;

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main>
        {/* ---- Hero ---------------------------------------------- */}
        <section className="mx-auto max-w-[1180px] px-5 pt-14 pb-20 sm:px-8 sm:pt-20 lg:pt-24">
          <HeroCapture />
        </section>

        {/* ---- Sources ------------------------------------------- */}
        <section
          id="sources"
          className="border-y border-hairline bg-surface"
          aria-labelledby="sources-heading"
        >
          <div className="mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:gap-12">
            <h2 id="sources-heading" className="eyebrow shrink-0">
              Sources we read
            </h2>
            <ul className="flex flex-wrap items-center gap-x-7 gap-y-3">
              {SOURCES.map((source) => (
                <li
                  key={source}
                  className="font-mono text-[0.8125rem] font-medium tracking-tight text-ink-soft"
                >
                  {MARKETPLACE_LABELS[source]}
                </li>
              ))}
              <li className="font-mono text-[0.8125rem] text-ink-faint">
                + anywhere else you find it
              </li>
            </ul>
          </div>
        </section>

        {/* ---- Process ------------------------------------------- */}
        <section
          id="process"
          className="mx-auto max-w-[1180px] px-5 py-24 sm:px-8"
          aria-labelledby="process-heading"
        >
          <div className="max-w-2xl">
            <p className="eyebrow">The route</p>
            <h2 id="process-heading" className="display mt-4 text-[2rem] sm:text-[2.75rem]">
              Five steps between a link and a loading dock.
            </h2>
          </div>

          <ol className="mt-14 grid gap-px overflow-hidden rounded-[12px] border border-hairline bg-hairline md:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex flex-col bg-surface p-6">
                <span className="font-mono text-[0.6875rem] tracking-[0.16em] text-cargo">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-display text-[1.0625rem] font-bold tracking-[-0.01em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-[0.875rem] leading-relaxed text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---- The quote ----------------------------------------- */}
        <section
          id="quote-sample"
          className="border-t border-hairline bg-surface"
          aria-labelledby="quote-heading"
        >
          <div className="mx-auto grid max-w-[1180px] items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:gap-20">
            <div>
              <p className="eyebrow">What you get back</p>
              <h2 id="quote-heading" className="display mt-4 text-[2rem] sm:text-[2.75rem]">
                A number you can
                <br />
                take apart.
              </h2>
              <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-ink-muted">
                Most sourcing agents quote one figure and leave you guessing where the margin sits.
                We show every line: what the goods cost, what the freight costs, what we charge. If
                a line looks wrong, you can argue with that line.
              </p>

              <dl className="mt-9 grid max-w-md grid-cols-2 gap-x-8 gap-y-6">
                {[
                  ["Quote returned within", "24 hours"],
                  ["Inspection photos per order", "Always"],
                  ["Suppliers vetted before purchase", "Every one"],
                  ["Hidden fees at delivery", "None"],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-[0.8125rem] leading-snug text-ink-muted">{term}</dt>
                    <dd className="mt-1 font-display text-[1.0625rem] font-bold text-ink">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Sample quotation — same document language as the manifest. */}
            <div className="overflow-hidden rounded-[12px] border border-hairline bg-paper shadow-card">
              <header className="flex items-center justify-between border-b border-hairline bg-surface px-5 py-3.5">
                <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-soft">
                  Sample quotation
                </span>
                <span className="font-mono text-[0.625rem] tracking-[0.1em] text-ink-faint">
                  HC-QT-000125
                </span>
              </header>

              <dl className="px-5 py-2">
                {QUOTE_LINES.map((line) => (
                  <div
                    key={line.label}
                    className="flex items-baseline justify-between gap-6 border-b border-hairline/70 py-3 last:border-0"
                  >
                    <dt className="text-[0.875rem] text-ink-muted">{line.label}</dt>
                    <dd className="shrink-0 font-mono text-[0.8125rem] tabular-nums text-ink">
                      ${line.amount}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="flex items-baseline justify-between gap-6 border-t border-hairline bg-surface px-5 py-4">
                <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-soft">
                  Estimated total
                </span>
                <span className="font-display text-[1.375rem] font-extrabold tabular-nums tracking-[-0.02em] text-ink">
                  $1,100.00
                </span>
              </div>

              <p className="border-t border-hairline px-5 py-3.5 text-[0.75rem] leading-relaxed text-ink-faint">
                Illustrative only. Freight, duties and transit time depend on destination, weight,
                dimensions and method.
              </p>
            </div>
          </div>
        </section>

        {/* ---- Close --------------------------------------------- */}
        <section className="mx-auto max-w-[1180px] px-5 py-24 sm:px-8">
          <div className="rounded-[14px] border border-hairline bg-surface px-7 py-14 text-center shadow-card sm:px-14">
            <h2 className="display mx-auto max-w-2xl text-[2rem] sm:text-[2.75rem]">
              You already know what you want. Send it over.
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-ink-muted">
              A link, a photo, or a sentence describing it. No account, no commitment, no charge for
              the quote.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink href="/quote" size="lg">
                Request a quote
              </ButtonLink>
              <ButtonLink href="/how-it-works" size="lg" variant="secondary">
                See how it works
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
