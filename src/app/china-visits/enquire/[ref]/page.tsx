import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyReference } from "@/components/quote/copy-reference";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { ButtonLink } from "@/components/ui/button";
import { getVisitEnquiryByRef } from "@/lib/visit-enquiries";

export const metadata: Metadata = {
  title: "Enquiry received",
  robots: { index: false, follow: false },
};

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-4 border-b border-hairline/70 py-2.5 last:border-0">
      <span className="w-[6.5rem] shrink-0 font-mono text-xs uppercase tracking-[0.14em] text-ink-faint">
        {label}
      </span>
      <span className="min-w-0 flex-1 text-sm text-ink">{value}</span>
    </div>
  );
}

/** The check draws itself in: the one celebratory beat on the page. */
function SuccessMark() {
  return (
    <span
      aria-hidden
      className="pop-in mb-6 grid size-14 place-items-center rounded-full bg-cleared/15 text-cleared"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path className="draw" pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

// Draft copy: the owner must review every line before launch.
export default async function VisitEnquiryConfirmationPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const { ref } = await params;
  const enquiry = await getVisitEnquiryByRef(decodeURIComponent(ref));

  if (!enquiry) notFound();

  // First name only, and never the email: the reference is the only credential
  // on this page, so it shows no more than a shoulder-surfer needs to see.
  const firstName = enquiry.name.split(/\s+/)[0];

  return (
    <>
      <SiteHeader />
      <main data-clarity-mask="true" className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <SuccessMark />
          <p className="eyebrow">Enquiry received</p>
          <h1 className="display mt-4 text-3xl sm:text-4xl">Thank you, {firstName}.</h1>
          <p className="mt-5 text-base leading-relaxed text-ink-muted">
            We have your enquiry. Our team will reply to the email you gave us. Keep the reference
            below if you want to mention it when we write.
          </p>
        </div>

        <div
          className="rise-in mt-9 inline-flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border border-hairline bg-surface px-6 py-5 shadow-card"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <div>
            <p className="eyebrow">Your reference</p>
            <p className="mt-1.5 font-mono text-2xl font-medium tracking-[0.06em] text-ink">
              {enquiry.ref}
            </p>
          </div>
          <CopyReference value={enquiry.ref} />
        </div>

        <section aria-labelledby="summary-heading" className="mt-12 max-w-2xl">
          <h2 id="summary-heading" className="eyebrow">
            What you sent
          </h2>
          <div className="mt-4 rounded-md border border-hairline bg-surface px-4 py-2 shadow-card">
            <Row label="Dates" value={enquiry.preferredDates} />
            <Row
              label="Group"
              value={`${enquiry.groupSize} ${enquiry.groupSize === 1 ? "person" : "people"}`}
            />
          </div>
        </section>

        <div className="mt-10">
          <ButtonLink href="/china-visits" variant="secondary">
            Back to China visits
          </ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
