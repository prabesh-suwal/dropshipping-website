import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { TrackForm } from "@/components/site/track-form";
import { getRequestByRef } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Track a request",
  robots: { index: false, follow: false },
  description: "Enter your Droppershub reference to see where your request has got to.",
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

      <main data-clarity-mask="true" className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-lg">
          <p className="eyebrow">Tracking</p>
          <h1 className="display mt-4 text-3xl sm:text-4xl">Where&rsquo;s my request?</h1>
          <p className="mt-5 text-base leading-relaxed text-ink-muted">
            Enter the reference from your confirmation email. It looks like{" "}
            <span className="font-mono text-base text-ink">HC-2026-K4R9TQ</span>.
          </p>

          <TrackForm initialRef={ref ?? ""} submitted={submitted} />

          <p className="mt-10 border-t border-hairline pt-6 text-sm leading-relaxed text-ink-muted">
            Lost the reference? Reply to your confirmation email and we&rsquo;ll find the request
            for you.
          </p>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
