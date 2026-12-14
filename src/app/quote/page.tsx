import { WizardLoader } from "@/components/quote/wizard-loader";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { pageMetadata } from "@/lib/seo/metadata";
import { PAGES } from "@/lib/seo/pages";

export const metadata = pageMetadata(PAGES.quote);


export default function QuotePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
        <WizardLoader />
      </main>
      <SiteFooter />
    </>
  );
}
