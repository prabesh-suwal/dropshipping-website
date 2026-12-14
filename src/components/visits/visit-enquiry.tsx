import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

/** The one orange button on a dark band. It opens the on-site enquiry form. */
export function VisitEnquiry({ className }: { className?: string }) {
  return (
    <ButtonLink href="/china-visits/enquire" size="lg" className={className}>
      Enquire about a visit
      <ArrowRight className="size-4" aria-hidden />
    </ButtonLink>
  );
}
