import { Capabilities } from "@/components/home/capabilities";
import { ClosingCta } from "@/components/home/closing-cta";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { Process } from "@/components/home/process";
import { QuoteSample } from "@/components/home/quote-sample";
import { Stats } from "@/components/home/stats";
import { TradeLanes } from "@/components/home/trade-lanes";
import { Reveal } from "@/components/motion/reveal";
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
          <div className="mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:gap-12">
            <h2 id="sources-heading" className="eyebrow shrink-0">
              Sources we read
            </h2>
            <ul className="flex flex-wrap items-center gap-x-7 gap-y-3">
              {SOURCES.map((source, index) => (
                <Reveal as="li" key={source} delay={index * 0.05} direction="none">
                  <span className="font-mono text-[0.8125rem] font-medium tracking-tight text-ink-soft">
                    {MARKETPLACE_LABELS[source]}
                  </span>
                </Reveal>
              ))}
              <li className="font-mono text-[0.8125rem] text-ink-faint">
                + anywhere else you find it
              </li>
            </ul>
          </div>
        </section>

        <Capabilities />
        <TradeLanes />
        <Process />
        <QuoteSample />
        <Faq />
        <ClosingCta />
      </main>

      <SiteFooter />
    </>
  );
}
