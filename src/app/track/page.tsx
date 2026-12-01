import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Search, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { getRequestByRef } from "@/lib/requests";

// Reads cookies and the database per request, so there is nothing to
// prerender. Opt out of the cacheComponents prerender pass explicitly.
export const instant = false;

export const metadata: Metadata = {
  title: "Track a request",
  description: "Enter your HAMROCARGO reference to see where your request has got to.",
};

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  const submitted = typeof ref === "string" && ref.trim().length > 0;

  if (submitted) {
    const request = await getRequestByRef(ref);
    if (request) redirect(`/quote/${request.ref}`);
  }

  return (
    <>
      <SiteHeader />

      <main className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-lg">
          <p className="eyebrow">Tracking</p>
          <h1 className="display mt-4 text-[2rem] sm:text-[2.5rem]">Where&rsquo;s my request?</h1>
          <p className="mt-5 text-[1.0625rem] leading-relaxed text-ink-muted">
            Enter the reference from your confirmation email. It looks like{" "}
            <span className="font-mono text-[0.9375rem] text-ink">HC-2026-K4R9TQ</span>.
          </p>

          <form action="/track" method="get" className="mt-8">
            <label htmlFor="ref" className="eyebrow">
              Reference
            </label>
            <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
              <div className="flex flex-1 items-center gap-3 rounded-[8px] border border-hairline-strong bg-surface px-4 shadow-card focus-within:border-cargo">
                <Search className="size-[18px] shrink-0 text-ink-faint" aria-hidden />
                <input
                  id="ref"
                  name="ref"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  defaultValue={ref ?? ""}
                  placeholder="HC-2026-K4R9TQ"
                  aria-invalid={submitted || undefined}
                  aria-describedby={submitted ? "ref-error" : undefined}
                  className="h-12 w-full min-w-0 bg-transparent font-mono text-sm uppercase tracking-[0.06em] text-ink outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-faint/70"
                />
              </div>
              <Button type="submit" size="lg">
                Find it
              </Button>
            </div>

            {submitted && (
              <p
                id="ref-error"
                className="mt-3 flex items-start gap-2 rounded-[7px] border border-flag/30 bg-flag-wash px-4 py-3 text-[0.875rem] text-flag"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                No request matches that reference. Check it against your confirmation email —
                letters and digits only, no spaces.
              </p>
            )}
          </form>

          <p className="mt-10 border-t border-hairline pt-6 text-[0.875rem] leading-relaxed text-ink-muted">
            Lost the reference? Reply to your confirmation email and we&rsquo;ll find the request
            for you.
          </p>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
