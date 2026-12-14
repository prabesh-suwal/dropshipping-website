import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Mail } from "lucide-react";
import { AdminShell, StatusBadge } from "@/components/admin/shell";
import { ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { isSignedIn } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { isValidVisitReference, normalizeVisitReference } from "@/lib/reference";
import { mailtoHref } from "@/lib/site";
import { VISIT_STATUSES, type VisitStatus } from "@/lib/validation/visit-enquiry";
import { setVisitStatus } from "../../actions";

export const metadata: Metadata = {
  title: "Visit enquiry",
  robots: { index: false, follow: false },
};

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-4 border-b border-hairline/70 py-2.5 last:border-0">
      <span className="w-[6rem] shrink-0 font-mono text-xs uppercase tracking-[0.14em] text-ink-faint">
        {label}
      </span>
      <span className="min-w-0 flex-1 break-words text-sm text-ink">{value}</span>
    </div>
  );
}

/** The one forward step from each status; CONFIRMED and CLOSED have none. */
const ADVANCE: Partial<Record<VisitStatus, { to: VisitStatus; label: string; text: string }>> = {
  NEW: {
    to: "CONTACTED",
    label: "Mark as contacted",
    text: "Reply to the visitor, then mark it contacted so it leaves the new pile.",
  },
  CONTACTED: {
    to: "CONFIRMED",
    label: "Mark as confirmed",
    text: "Waiting on the visitor. Mark it confirmed once dates and group are agreed.",
  },
};

export default async function AdminVisitPage({ params }: { params: Promise<{ ref: string }> }) {
  if (!(await isSignedIn())) redirect("/admin/login");

  const { ref } = await params;
  const decoded = decodeURIComponent(ref);
  if (!isValidVisitReference(decoded)) notFound();

  const enquiry = await prisma.visitEnquiry.findUnique({
    where: { ref: normalizeVisitReference(decoded) },
  });
  if (!enquiry) notFound();

  const advance = ADVANCE[enquiry.status];
  const reply = mailtoHref(enquiry.email, `Your China visit enquiry ${enquiry.ref}`);

  return (
    <AdminShell>
      <Link
        href="/admin/visits"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        All visit enquiries
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <h1 className="font-mono text-2xl font-medium tracking-[0.06em] text-ink">{enquiry.ref}</h1>
        <StatusBadge status={enquiry.status} />
      </div>

      <section
        aria-labelledby="next-step-heading"
        className="mt-6 rounded-md border border-hairline bg-surface p-4 shadow-card sm:p-5"
      >
        <h2 id="next-step-heading" className="eyebrow">
          Next step
        </h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="min-w-0 flex-1 text-sm text-ink">
            {advance?.text ??
              (enquiry.status === "CONFIRMED"
                ? "This visit is confirmed. Nothing more to do here yet."
                : "This enquiry is closed.")}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {reply && (
              <ButtonLink href={reply} variant="secondary">
                <Mail className="size-4" aria-hidden />
                Reply by email
              </ButtonLink>
            )}
            {advance && (
              <form action={setVisitStatus}>
                <input type="hidden" name="enquiryId" value={enquiry.id} />
                <input type="hidden" name="status" value={advance.to} />
                <SubmitButton pendingLabel="Saving">{advance.label}</SubmitButton>
              </form>
            )}
          </div>
        </div>

        <details className="group mt-4 border-t border-hairline pt-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm text-ink-muted transition-colors hover:text-ink">
            Change status manually
          </summary>
          <form action={setVisitStatus} className="mt-2 flex items-center gap-2">
            <input type="hidden" name="enquiryId" value={enquiry.id} />
            <label htmlFor="status" className="sr-only">
              Status
            </label>
            <Select id="status" name="status" defaultValue={enquiry.status} className="h-11 text-sm">
              {VISIT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
            <SubmitButton variant="secondary" size="sm" pendingLabel="Updating">
              Update
            </SubmitButton>
          </form>
        </details>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <section aria-labelledby="notes-heading">
          <h2 id="notes-heading" className="eyebrow">
            Notes from the visitor
          </h2>
          <div className="mt-4 rounded-md border border-hairline bg-surface p-4 shadow-card">
            {enquiry.notes ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                {enquiry.notes}
              </p>
            ) : (
              <p className="text-sm text-ink-muted">No notes.</p>
            )}
          </div>
        </section>

        <section aria-labelledby="details-heading">
          <h2 id="details-heading" className="eyebrow">
            Visitor
          </h2>
          <div className="mt-4 rounded-md border border-hairline bg-surface px-4 py-2 shadow-card">
            <Row label="Name" value={enquiry.name} />
            <Row
              label="Email"
              value={
                <a
                  href={`mailto:${enquiry.email}`}
                  className="underline underline-offset-4 hover:text-ink-muted"
                >
                  {enquiry.email}
                </a>
              }
            />
            {enquiry.company && <Row label="Company" value={enquiry.company} />}
            <Row label="Dates" value={enquiry.preferredDates} />
            <Row label="Group" value={enquiry.groupSize} />
            <Row label="Received" value={DATE_FORMAT.format(enquiry.createdAt)} />
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
