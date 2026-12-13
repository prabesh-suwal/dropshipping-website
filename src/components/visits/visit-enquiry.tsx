import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/site";

/** The one orange button on a dark band, or an honest note until an address is set. */
export function VisitEnquiry({ className }: { className?: string }) {
  const href = mailtoHref(CONTACT_EMAIL, "China visit enquiry");
  if (href) {
    return (
      <ButtonLink href={href} size="lg" className={className}>
        Enquire about a visit
        <ArrowRight className="size-4" aria-hidden />
      </ButtonLink>
    );
  }
  return (
    <p className="max-w-md rounded-md border border-onband/20 bg-onband/5 p-4 text-left text-sm text-onband-muted">
      Visit enquiries are opening soon. In the meantime,{" "}
      <Link href="/quote" className="font-medium text-onband underline underline-offset-4">
        send us a sourcing request
      </Link>{" "}
      and mention your trip in the notes.
    </p>
  );
}
