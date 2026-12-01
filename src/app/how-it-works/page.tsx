import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { MARKETPLACE_LABELS } from "@/lib/sourcing/parse-link";
import { SHIPPING_PREFERENCES, SHIPPING_PREFERENCE_COPY } from "@/lib/validation/request";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "What happens between sending us a product link and the goods arriving: sourcing, quotation, inspection, consolidation and freight.",
};

const STAGES = [
  {
    label: "You send it",
    body: "A link from 1688, Taobao, Tmall, Alibaba, AliExpress, JD or Pinduoduo. A photo taken at a trade show. A video of a product on a competitor's shelf. A sentence describing what you need. Any of these is enough to start — you do not need to know who makes it.",
  },
  {
    label: "We find who makes it",
    body: "Our team in Guangzhou identifies the manufacturer rather than the reseller wherever we can, checks they are a real operating business, and negotiates at the volume you asked for. If the item you sent is not available, we come back with the closest thing that is, and tell you how it differs.",
  },
  {
    label: "You get a quote you can take apart",
    body: "Goods, domestic freight inside China, inspection, packaging, international freight, duties where we can estimate them, and our fee — each on its own line. The quote states the currency, how long it holds, what it assumes and what it excludes. Nothing is bought until you approve it.",
  },
  {
    label: "We buy, receive and inspect",
    body: "Goods arrive at our warehouse where they are counted, checked against your specification and photographed. You see the photographs. If something is wrong, it is caught in Guangzhou, not after it has crossed an ocean.",
  },
  {
    label: "We consolidate and ship",
    body: "Orders from several suppliers combine into one shipment, which is where most of the saving on freight comes from. We prepare customs documentation and hand over to the carrier with tracking that runs through to your door.",
  },
];

const SOURCES = ["1688", "taobao", "tmall", "alibaba", "aliexpress", "jd", "pinduoduo"] as const;

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />

      <main className="mx-auto max-w-[1180px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h1 className="display mt-4 text-[2.25rem] sm:text-[3rem]">
            From a link to a loading dock.
          </h1>
          <p className="mt-6 text-[1.0625rem] leading-relaxed text-ink-muted">
            Importing from China normally means finding suppliers, judging which are real,
            negotiating in another language, arranging inspection, and booking freight — five jobs,
            usually five companies. This is all five, quoted as one line-by-line price.
          </p>
        </div>

        {/* ---- Stages ------------------------------------------ */}
        <ol className="mt-16 border-t border-hairline">
          {STAGES.map((stage, index) => (
            <li
              key={stage.label}
              className="grid gap-x-10 gap-y-3 border-b border-hairline py-9 md:grid-cols-[4rem_minmax(0,22rem)_minmax(0,1fr)]"
            >
              <span className="font-mono text-[0.6875rem] tracking-[0.16em] text-cargo">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h2 className="font-display text-[1.25rem] font-bold tracking-[-0.015em] text-ink">
                {stage.label}
              </h2>
              <p className="text-[0.9375rem] leading-relaxed text-ink-muted">{stage.body}</p>
            </li>
          ))}
        </ol>

        {/* ---- Sources ----------------------------------------- */}
        <section id="sources" className="scroll-mt-24 pt-20" aria-labelledby="sources-heading">
          <p className="eyebrow">Supported sources</p>
          <h2 id="sources-heading" className="display mt-4 text-[1.75rem] sm:text-[2.25rem]">
            Paste a link from any of these.
          </h2>
          <p className="mt-5 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-muted">
            We read the marketplace and the item number straight from the URL. If your link is from
            somewhere else — or is a share link that hides the item behind a redirect — send it
            anyway and we will open it.
          </p>

          <ul className="mt-8 grid gap-px overflow-hidden rounded-[10px] border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
            {SOURCES.map((source) => (
              <li key={source} className="bg-surface px-5 py-4">
                <span className="font-mono text-[0.875rem] font-medium text-ink">
                  {MARKETPLACE_LABELS[source]}
                </span>
              </li>
            ))}
            <li className="bg-surface px-5 py-4">
              <span className="font-mono text-[0.875rem] text-ink-faint">Anywhere else</span>
            </li>
          </ul>
        </section>

        {/* ---- Shipping ---------------------------------------- */}
        <section id="shipping" className="scroll-mt-24 pt-20" aria-labelledby="shipping-heading">
          <p className="eyebrow">Shipping methods</p>
          <h2 id="shipping-heading" className="display mt-4 text-[1.75rem] sm:text-[2.25rem]">
            Priced against your destination, not a table.
          </h2>
          <p className="mt-5 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-muted">
            Freight cost depends on weight, volume, destination and season, so we quote it per
            order rather than publishing a rate card that would be wrong by the time you read it.
          </p>

          <ul className="mt-8 grid gap-px overflow-hidden rounded-[10px] border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-3">
            {SHIPPING_PREFERENCES.filter((p) => p !== "ADVISE").map((preference) => (
              <li key={preference} className="bg-surface px-5 py-5">
                <h3 className="font-display text-[1rem] font-bold text-ink">
                  {SHIPPING_PREFERENCE_COPY[preference].label}
                </h3>
                <p className="mt-1.5 text-[0.875rem] text-ink-muted">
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
          <h2 id="inspection-heading" className="display mt-4 text-[1.75rem] sm:text-[2.25rem]">
            Checked before it leaves China.
          </h2>
          <p className="mt-5 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-muted">
            Every order is counted and checked against your specification at our warehouse, and
            photographed before packing. A problem found in Guangzhou costs a conversation with the
            supplier. The same problem found at your door costs a return shipment across the world.
          </p>
        </section>

        {/* ---- Close ------------------------------------------- */}
        <section className="mt-24 rounded-[14px] border border-hairline bg-surface px-7 py-14 text-center shadow-card sm:px-14">
          <h2 className="display mx-auto max-w-xl text-[1.75rem] sm:text-[2.25rem]">
            Start with one product and see what comes back.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[0.9375rem] leading-relaxed text-ink-muted">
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
