import { Capabilities } from "@/components/home/capabilities";
import { ChinaVisitsTeaser } from "@/components/home/china-visits-teaser";
import { ClosingCta } from "@/components/home/closing-cta";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { Process } from "@/components/home/process";
import { QuoteSample } from "@/components/home/quote-sample";
import { Stats } from "@/components/home/stats";
import { TradeLanes } from "@/components/home/trade-lanes";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { MARKETPLACE_LABELS } from "@/lib/sourcing/parse-link";

const SOURCES = ["1688", "taobao", "tmall", "alibaba", "aliexpress", "jd", "pinduoduo"] as const;

/**
 * The homepage tells one story in order: what we do → how big → what we
 * handle → where it goes → how it works → what you get back → questions →
 * start. Dark sections bracket the page and mark the global, cinematic beats;
 * the readable middle stays light.
 */
export default function HomePage() {
  return (
    <>
      <SiteHeader overHero />

      <main>
        <Hero />
        <Stats />

        {/* Sources strip — small, factual, and it answers the first question
            a buyer has: "will it read my link?" */}
        <section
          id="sources"
          className="border-b border-hairline bg-surface"
          aria-labelledby="sources-heading"
        >
          <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:gap-12">
            <h2 id="sources-heading" className="eyebrow shrink-0">
              Sources we read
            </h2>
            <ul className="flex flex-wrap items-center gap-x-7 gap-y-3">
              {SOURCES.map((source) => (
                <li key={source} className="flex items-center gap-2">
                  <span className={`size-2 rounded-full bg-ink-faint`} aria-hidden />
                  <span className="font-mono text-sm font-medium tracking-tight text-ink-soft">
                    {MARKETPLACE_LABELS[source]}
                  </span>
                </li>
              ))}
              <li className="font-mono text-sm text-ink-faint">
                + anywhere else you find it
              </li>
            </ul>
          </div>
        </section>

        <Capabilities />
        <TradeLanes />
        <Process />
        <ChinaVisitsTeaser />
        <QuoteSample />
        <Faq />
        <ClosingCta />
      </main>

      <SiteFooter />
    </>
  );
}
