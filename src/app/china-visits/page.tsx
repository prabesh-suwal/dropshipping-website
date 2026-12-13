import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "China visits",
  description:
    "Visiting China for business? Droppershub hosts you and manages everything on the ground.",
};

// Draft copy: the owner must review every line before launch.
const INCLUDED = [
  "Supplier and factory visits arranged in advance",
  "A local team and interpreter with you throughout",
  "Travel, transfers and logistics handled",
  "Inspection and negotiation on the spot",
];

export default function ChinaVisitsPage() {
  const href = mailtoHref(CONTACT_EMAIL, "China visit enquiry");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">China visits</p>
          <h1 className="display mt-4 text-3xl sm:text-5xl">
            Visit China. We manage everything on the ground.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-muted">
            Meet your suppliers face to face without the logistics. Our team in Guangzhou plans the
            trip, hosts you, and handles the details so you can focus on the business.
          </p>

          <ul className="mt-8 space-y-3">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-3 text-base text-ink">
                <Check className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-10">
            {href ? (
              <ButtonLink href={href} size="lg">
                Enquire about a visit
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            ) : (
              <p className="rounded-md border border-hairline bg-surface p-4 text-sm text-ink-muted">
                Visit enquiries are opening soon. In the meantime,{" "}
                <Link href="/quote" className="font-medium text-ink underline underline-offset-4">
                  send us a sourcing request
                </Link>{" "}
                and mention your trip in the notes.
              </p>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
