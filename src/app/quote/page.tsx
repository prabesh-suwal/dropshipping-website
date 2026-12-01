import type { Metadata } from "next";
import { WizardLoader } from "@/components/quote/wizard-loader";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";

export const metadata: Metadata = {
  title: "Request a quote",
  description:
    "Tell us what to source — a link, a photo, a video or a description — and we'll come back with an itemised quote.",
};

export default function QuotePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-5 py-12 sm:px-8 sm:py-16">
        <WizardLoader />
      </main>
      <SiteFooter />
    </>
  );
}
