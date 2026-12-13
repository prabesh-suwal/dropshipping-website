import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, Film, Plus, Trash2 } from "lucide-react";
import { AdminShell, StatusBadge } from "@/components/admin/shell";
import { ButtonLink } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Select, TextInput } from "@/components/ui/field";
import { isSignedIn } from "@/lib/admin-auth";
import { countryName } from "@/lib/countries";
import { prisma } from "@/lib/db";
import { formatCents } from "@/lib/quote-payload";
import { isValidReference, normalizeReference } from "@/lib/reference";
import { SHIPPING_PREFERENCE_COPY, type ShippingPreference } from "@/lib/validation/request";
import {
  addQuoteLine,
  createQuotation,
  removeQuoteLine,
  sendQuotation,
  setRequestStatus,
} from "../actions";

export const metadata: Metadata = {
  title: "Request",
  robots: { index: false, follow: false },
};

const LINE_KINDS = [
  ["PRODUCT", "Product cost"],
  ["DOMESTIC_SHIPPING", "China domestic shipping"],
  ["INSPECTION", "Quality inspection"],
  ["PACKAGING", "Packaging"],
  ["FREIGHT", "International freight"],
  ["DUTIES", "Duties and taxes"],
  ["SERVICE_FEE", "Service fee"],
  ["DISCOUNT", "Discount"],
] as const;

const STATUSES = ["SUBMITTED", "IN_REVIEW", "QUOTED", "APPROVED", "CANCELLED"] as const;

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-4 border-b border-hairline/70 py-2.5 last:border-0">
      <span className="w-[6rem] shrink-0 font-mono text-xs uppercase tracking-[0.14em] text-ink-faint">
        {label}
      </span>
      <span className="min-w-0 flex-1 text-sm text-ink">{value}</span>
    </div>
  );
}

export default async function AdminRequestPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  if (!(await isSignedIn())) redirect("/admin/login");

  const { ref } = await params;
  const decoded = decodeURIComponent(ref);
  if (!isValidReference(decoded)) notFound();

  const request = await prisma.sourcingRequest.findUnique({
    where: { ref: normalizeReference(decoded) },
    include: {
      items: {
        orderBy: { position: "asc" },
        include: { attachments: { orderBy: { createdAt: "asc" } } },
      },
      quotations: {
        orderBy: { createdAt: "desc" },
        include: { lines: { orderBy: { position: "asc" } } },
      },
    },
  });

  if (!request) notFound();

  const quotation = request.quotations[0] ?? null;
  const total = quotation?.lines.reduce((sum, line) => sum + line.amountCents, 0) ?? 0;

  type Next = { kind: "start" | "add-line" | "send" | "approve" | "none"; text: string };
  const next: Next =
    request.status === "CANCELLED"
      ? { kind: "none", text: "This request was cancelled. Nothing more to do." }
      : request.status === "APPROVED"
        ? { kind: "none", text: "The customer approved the quote. Nothing more to do here yet." }
        : !quotation
          ? {
              kind: "start",
              text: "Read the request, then start a quotation to price it line by line.",
            }
          : quotation.status === "DRAFT"
            ? quotation.lines.length === 0
              ? {
                  kind: "add-line",
                  text: "Add the first cost line to the quotation. You can send it once it has lines.",
                }
              : {
                  kind: "send",
                  text: "The quotation has lines. Sending marks the request as quoted and starts a 14-day validity.",
                }
            : {
                kind: "approve",
                text: "The quote is with the customer. Mark it approved once they accept.",
              };

  return (
    <AdminShell>
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        All requests
      </Link>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <h1 className="font-mono text-2xl font-medium tracking-[0.06em] text-ink">
            {request.ref}
          </h1>
          <StatusBadge status={request.status} />
        </div>

      </div>

      {/* One next step, decided by where the request is. The status dropdown
          is still here for corrections, but it no longer sits beside the
          real action as an equal. */}
      <section
        aria-labelledby="next-step-heading"
        className="mt-6 rounded-md border border-hairline bg-surface p-4 shadow-card sm:p-5"
      >
        <h2 id="next-step-heading" className="eyebrow">
          Next step
        </h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="min-w-0 flex-1 text-sm text-ink">{next.text}</p>

          {next.kind === "start" && (
            <form action={createQuotation}>
              <input type="hidden" name="requestId" value={request.id} />
              <SubmitButton pendingLabel="Starting">
                <Plus className="size-4" aria-hidden />
                Start a quotation
              </SubmitButton>
            </form>
          )}

          {next.kind === "add-line" && (
            <ButtonLink href="#add-line">
              <Plus className="size-4" aria-hidden />
              Add the first line
            </ButtonLink>
          )}

          {next.kind === "send" && quotation && (
            <form action={sendQuotation}>
              <input type="hidden" name="quotationId" value={quotation.id} />
              <SubmitButton pendingLabel="Sending quote">Send quote to customer</SubmitButton>
            </form>
          )}

          {next.kind === "approve" && (
            <form action={setRequestStatus}>
              <input type="hidden" name="requestId" value={request.id} />
              <input type="hidden" name="status" value="APPROVED" />
              <SubmitButton pendingLabel="Saving">Mark as approved</SubmitButton>
            </form>
          )}
        </div>

        <details className="group mt-4 border-t border-hairline pt-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm text-ink-muted transition-colors hover:text-ink">
            Change status manually
          </summary>
          <form action={setRequestStatus} className="mt-2 flex items-center gap-2">
            <input type="hidden" name="requestId" value={request.id} />
            <label htmlFor="status" className="sr-only">
              Status
            </label>
            <Select id="status" name="status" defaultValue={request.status} className="h-11 text-sm">
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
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
        {/* ---- Lines ------------------------------------------ */}
        <section aria-labelledby="items-heading">
          <h2 id="items-heading" className="eyebrow">
            Requested products
          </h2>

          <div className="mt-4 space-y-4">
            {request.items.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-md border border-hairline bg-surface shadow-card"
              >
                <header className="flex items-center justify-between border-b border-hairline bg-surface-sunk px-4 py-2.5">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-ink-soft">
                    Line {String(item.position).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-ink">
                    ×{item.quantity.toLocaleString("en-US")}
                  </span>
                </header>

                <div className="px-4 py-2">
                  {item.title && <Row label="Product" value={item.title} />}
                  {item.sourceUrl && (
                    <Row
                      label="Link"
                      value={
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="inline-flex items-center gap-1.5 break-all font-mono text-sm text-ink underline underline-offset-4"
                        >
                          {item.sourceMarketplace ?? "Source"}
                          {item.sourceItemId ? ` · ${item.sourceItemId}` : ""}
                          <ExternalLink className="size-3 shrink-0" aria-hidden />
                        </a>
                      }
                    />
                  )}
                  {item.description && (
                    <Row
                      label="Spec"
                      value={<span className="whitespace-pre-wrap">{item.description}</span>}
                    />
                  )}
                  {item.variations && <Row label="Variations" value={item.variations} />}
                  {item.targetPriceCents !== null && (
                    <Row
                      label="Target"
                      value={
                        <span className="font-mono tabular-nums">
                          {formatCents(item.targetPriceCents)} / unit
                        </span>
                      }
                    />
                  )}
                </div>

                {item.attachments.length > 0 && (
                  <div className="border-t border-hairline px-4 py-3">
                    <ul className="flex flex-wrap gap-2">
                      {item.attachments.map((attachment) => (
                        <li key={attachment.id}>
                          <a
                            href={`/api/uploads/${attachment.storageKey}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={attachment.originalName}
                            className="block size-20 overflow-hidden rounded-sm border border-hairline bg-surface-sunk transition-colors hover:border-ink-faint"
                          >
                            {attachment.kind === "PHOTO" ? (
                              <Image
                                src={`/api/uploads/${attachment.storageKey}`}
                                alt={attachment.originalName}
                                width={80}
                                height={80}
                                unoptimized
                                className="size-full object-cover"
                              />
                            ) : (
                              <span className="grid size-full place-items-center">
                                <Film className="size-5 text-ink-muted" aria-hidden />
                              </span>
                            )}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            ))}
          </div>

          {request.notes && (
            <div className="mt-6 rounded-md border border-hairline bg-surface p-4 shadow-card">
              <p className="eyebrow">Customer notes</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {request.notes}
              </p>
            </div>
          )}
        </section>

        {/* ---- Customer + quotation --------------------------- */}
        <div className="space-y-10">
          <section aria-labelledby="customer-heading">
            <h2 id="customer-heading" className="eyebrow">
              Customer
            </h2>
            <div className="mt-3 rounded-md border border-hairline bg-surface px-4 py-2 shadow-card">
              <Row label="Name" value={request.contactName} />
              <Row
                label="Email"
                value={
                  <a
                    href={`mailto:${request.contactEmail}?subject=${encodeURIComponent(`Your Droppershub quote · ${request.ref}`)}`}
                    className="break-all underline underline-offset-4"
                  >
                    {request.contactEmail}
                  </a>
                }
              />
              {request.company && <Row label="Company" value={request.company} />}
              {request.phone && <Row label="Phone" value={request.phone} />}
              <Row label="Destination" value={countryName(request.destinationCountry)} />
              <Row
                label="Freight"
                value={
                  SHIPPING_PREFERENCE_COPY[request.shippingPreference as ShippingPreference].label
                }
              />
            </div>
          </section>

          <section aria-labelledby="quote-heading">
            <h2 id="quote-heading" className="eyebrow">
              Quotation
            </h2>

            {!quotation ? (
              <p className="mt-3 rounded-md border border-dashed border-hairline-strong px-4 py-5 text-sm text-ink-muted">
                No quotation yet. Start one from the next step above.
              </p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-md border border-hairline bg-surface shadow-card">
                <header className="flex items-center justify-between border-b border-hairline bg-surface-sunk px-4 py-2.5">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-ink-soft">
                    {quotation.currency}
                  </span>
                  <StatusBadge status={quotation.status} />
                </header>

                {quotation.lines.length === 0 ? (
                  <p className="px-4 py-5 text-sm text-ink-muted">
                    No lines yet. Add the cost breakdown below.
                  </p>
                ) : (
                  <ul className="px-4 py-1">
                    {quotation.lines.map((line) => (
                      <li
                        key={line.id}
                        className="flex items-baseline gap-3 border-b border-hairline/70 py-2.5 last:border-0"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm text-ink">{line.label}</span>
                          <span className="font-mono text-xs uppercase tracking-[0.14em] text-ink-faint">
                            {line.kind.replace("_", " ")}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-sm tabular-nums text-ink">
                          {formatCents(line.amountCents, quotation.currency)}
                        </span>
                        {quotation.status === "DRAFT" && (
                          <form action={removeQuoteLine} className="shrink-0">
                            <input type="hidden" name="lineId" value={line.id} />
                            <button
                              type="submit"
                              aria-label={`Remove ${line.label}`}
                              className="-my-3 -mr-3 grid size-11 place-items-center rounded-sm text-ink-faint transition-colors hover:text-flag"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </form>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex items-baseline justify-between border-t border-hairline bg-surface-sunk px-4 py-3">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-ink-soft">
                    Total
                  </span>
                  <span className="font-display text-lg font-extrabold tabular-nums text-ink">
                    {formatCents(total, quotation.currency)}
                  </span>
                </div>

                {quotation.status === "DRAFT" && (
                  <>
                    <form
                      id="add-line"
                      action={addQuoteLine}
                      className="scroll-mt-20 space-y-2.5 border-t border-hairline p-4"
                    >
                      <input type="hidden" name="quotationId" value={quotation.id} />

                      <Select name="kind" defaultValue="PRODUCT" className="h-11 text-sm">
                        {LINE_KINDS.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </Select>

                      <TextInput
                        name="label"
                        required
                        maxLength={160}
                        placeholder="Product cost — 100 units"
                        className="h-11 text-sm"
                      />

                      <div className="flex gap-2.5">
                        <TextInput
                          name="amount"
                          required
                          inputMode="decimal"
                          mono
                          placeholder="800.00"
                          className="h-11"
                        />
                        <SubmitButton variant="secondary" size="sm" className="shrink-0" pendingLabel="Adding">
                          <Plus className="size-3.5" aria-hidden />
                          Add line
                        </SubmitButton>
                      </div>

                      <p className="text-xs text-ink-faint">
                        Discounts are stored as negative amounts automatically.
                      </p>
                    </form>

                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
