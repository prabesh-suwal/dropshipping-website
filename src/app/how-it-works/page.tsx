import { ButtonLink } from "@/components/ui/button";
import { StageList } from "@/components/how/stage-list";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { MARKETPLACE_LABELS } from "@/lib/sourcing/parse-link";
import { STAGES } from "@/content/process";
import { howTo } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/metadata";
import { PAGES } from "@/lib/seo/pages";
import { SHIPPING_PREFERENCES, SHIPPING_PREFERENCE_COPY } from "@/lib/validation/request";

export const metadata = pageMetadata(PAGES.howItWorks);


const SOURCES = ["1688", "taobao", "tmall", "alibaba", "aliexpress", "jd", "pinduoduo"] as const;

export default function HowItWorksPage() {
  return (
    <>
      <JsonLd data={howTo(STAGES)} />
      <SiteHeader />

      <main className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h1 className="display mt-4 text-4xl sm:text-5xl">
            From a link to a loading dock.
          </h1>
          <p className="mt-6 text-base leading-relaxed text-ink-muted">
            Importing from China normally means finding suppliers, judging which are real,
            negotiating in another language, arranging inspection, and booking freight — five jobs,
            usually five companies. This is all five, quoted as one line-by-line price.
          </p>
        </div>

        {/* ---- Stages ------------------------------------------ */}
        <StageList stages={STAGES} />

        {/* ---- Sources ----------------------------------------- */}
        <section id="sources" className="scroll-mt-24 pt-20" aria-labelledby="sources-heading">
          <p className="eyebrow">Supported sources</p>
          <h2 id="sources-heading" className="display mt-4 text-3xl sm:text-4xl">
            Paste a link from any of these.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            We read the marketplace and the item number straight from the URL. If your link is from
            somewhere else — or is a share link that hides the item behind a redirect — send it
            anyway and we will open it.
          </p>

          <ul className="mt-8 grid gap-px overflow-hidden rounded-md border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
            {SOURCES.map((source) => (
              <li key={source} className="bg-surface px-5 py-4">
                <span className="font-mono text-sm font-medium text-ink">
                  {MARKETPLACE_LABELS[source]}
                </span>
              </li>
            ))}
            <li className="bg-surface px-5 py-4">
              <span className="font-mono text-sm text-ink-faint">Anywhere else</span>
            </li>
          </ul>
        </section>

        {/* ---- Shipping ---------------------------------------- */}
        <section id="shipping" className="scroll-mt-24 pt-20" aria-labelledby="shipping-heading">
          <p className="eyebrow">Shipping methods</p>
          <h2 id="shipping-heading" className="display mt-4 text-3xl sm:text-4xl">
            Priced against your destination, not a table.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            Freight cost depends on weight, volume, destination and season, so we quote it per
            order rather than publishing a rate card that would be wrong by the time you read it.
          </p>

          <ul className="mt-8 grid gap-px overflow-hidden rounded-md border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-3">
            {SHIPPING_PREFERENCES.filter((p) => p !== "ADVISE").map((preference) => (
              <li key={preference} className="bg-surface px-5 py-5">
                <h3 className="font-display text-base font-bold text-ink">
                  {SHIPPING_PREFERENCE_COPY[preference].label}
                </h3>
                <p className="mt-1.5 text-sm text-ink-muted">
                  {SHIPPING_PREFERENCE_COPY[preference].detail}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ---- Inspection -------------------------------------- */}
        <section
          id="inspection"
          className="scroll-mt-24 pt-20"
          aria-labelledby="inspection-heading"
        >
          <p className="eyebrow">Quality inspection</p>
          <h2 id="inspection-heading" className="display mt-4 text-3xl sm:text-4xl">
            Checked before it leaves China.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            Every order is counted and checked against your specification at our warehouse, and
            photographed before packing. A problem found in Guangzhou costs a conversation with the
            supplier. The same problem found at your door costs a return shipment across the world.
          </p>
        </section>

        {/* ---- Close ------------------------------------------- */}
        <section className="mt-24 rounded-lg border border-hairline bg-surface px-7 py-14 text-center shadow-card sm:px-14">
          <h2 className="display mx-auto max-w-xl text-3xl sm:text-4xl">
            Start with one product and see what comes back.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-ink-muted">
            Quotes are free and there is nothing to sign. Send a link and judge us on the numbers.
          </p>
          <div className="mt-8">
            <ButtonLink href="/quote" size="lg">
              Request a quote
            </ButtonLink>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
