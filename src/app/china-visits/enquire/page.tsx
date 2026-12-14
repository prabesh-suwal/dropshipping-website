import type { Metadata } from "next";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { VisitEnquiryForm } from "@/components/visits/visit-enquiry-form";

export const metadata: Metadata = {
  title: "Enquire about a China visit",
  robots: { index: false, follow: true },
};

// Draft copy: the owner must review every line before launch.
export default function VisitEnquiryPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <p className="eyebrow">China visits</p>
          <h1 className="display mt-4 text-3xl sm:text-4xl">Tell us when you are coming.</h1>
          <p className="mt-5 text-base leading-relaxed text-ink-muted">
            A few details are enough to start. Our team in Guangzhou will reply to the email you
            give us.
          </p>
          <div className="mt-10">
            <VisitEnquiryForm />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
