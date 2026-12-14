import Link from "next/link";
import { WizardLoader } from "@/components/quote/wizard-loader";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { STAGES } from "@/content/process";
import { pageMetadata } from "@/lib/seo/metadata";
import { PAGES } from "@/lib/seo/pages";

export const metadata = pageMetadata(PAGES.quote);

// What happens between sending the request and getting a price: the two
// stages that follow "You send it", straight from the how-it-works copy.
const AFTER_SENDING = STAGES.slice(1, 3);

export default function QuotePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
        {/* The wizard loads in the browser only (its state lives in localStorage),
            so the page's own heading and its explanation are rendered here, on
            the server, where crawlers and screen readers get them straight away.
            The wizard's step titles are h2s beneath this. */}
        <h1 className="sr-only">Request a quote</h1>

        <WizardLoader />

        <section
          className="mt-20 border-t border-hairline pt-12"
          aria-labelledby="after-sending-heading"
        >
          <div className="grid gap-10 lg:grid-cols-[minmax(0,30%)_minmax(0,1fr)] lg:gap-20">
            <div>
              <p className="eyebrow">After you send it</p>
              <h2 id="after-sending-heading" className="display mt-4 text-2xl sm:text-3xl">
                What happens next.
              </h2>
            </div>

            <div>
              <ol className="grid gap-8 sm:grid-cols-2">
                {AFTER_SENDING.map((stage, index) => (
                  <li key={stage.label}>
                    <p className="font-mono text-xs tracking-[0.16em] text-ink-faint">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-2 font-display text-lg font-bold tracking-[-0.01em] text-ink">
                      {stage.label}
                    </h3>
                    <p className="mt-2 text-base leading-relaxed text-ink-muted">{stage.body}</p>
                  </li>
                ))}
              </ol>

              <p className="mt-8 text-sm text-ink-muted">
                The full process, from link to loading dock, is on{" "}
                <Link
                  href="/how-it-works"
                  className="font-medium text-ink underline underline-offset-4"
                >
                  how it works
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
