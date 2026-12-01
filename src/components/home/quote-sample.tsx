import { Reveal } from "@/components/motion/reveal";

const QUOTE_LINES = [
  { label: "Product cost — 100 units", amount: "800.00" },
  { label: "China domestic shipping", amount: "30.00" },
  { label: "Quality inspection", amount: "25.00" },
  { label: "International freight (est.)", amount: "180.00" },
  { label: "HAMROCARGO service fee", amount: "65.00" },
];

const PROMISES: Array<[string, string]> = [
  ["Quote returned within", "24 hours"],
  ["Inspection photos per order", "Always"],
  ["Suppliers vetted before purchase", "Every one"],
  ["Hidden fees at delivery", "None"],
];

export function QuoteSample() {
  return (
    <section
      id="quote-sample"
      className="border-t border-hairline bg-surface"
      aria-labelledby="quote-heading"
    >
      <div className="mx-auto grid max-w-[1180px] items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <Reveal direction="left">
          <p className="eyebrow">What you get back</p>
          <h2 id="quote-heading" className="display mt-4 text-[2rem] sm:text-[2.75rem]">
            A number you can
            <br />
            take apart.
          </h2>
          <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-ink-muted">
            Most sourcing agents quote one figure and leave you guessing where the margin sits. We
            show every line: what the goods cost, what the freight costs, what we charge. If a line
            looks wrong, you can argue with that line.
          </p>

          <dl className="mt-9 grid max-w-md grid-cols-2 gap-x-8 gap-y-6">
            {PROMISES.map(([term, value]) => (
              <div key={term}>
                <dt className="text-[0.8125rem] leading-snug text-ink-muted">{term}</dt>
                <dd className="mt-1 font-display text-[1.0625rem] font-bold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <Reveal direction="right" delay={0.1}>
          <div className="overflow-hidden rounded-[12px] border border-hairline bg-paper shadow-lift">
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
        </Reveal>
      </div>
    </section>
  );
}
