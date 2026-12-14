import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Film, Mail } from "lucide-react";
import { CopyReference } from "@/components/quote/copy-reference";
import { StatusTimeline, type RequestStatus } from "@/components/quote/status-timeline";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { countryName } from "@/lib/countries";
import { formatCents } from "@/lib/quote-payload";
import { getRequestByRef } from "@/lib/requests";
import { SHIPPING_PREFERENCE_COPY, type ShippingPreference } from "@/lib/validation/request";

export const metadata: Metadata = {
  title: "Your request",
  robots: { index: false, follow: false },
};

const DEADLINE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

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

export default async function RequestPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const request = await getRequestByRef(decodeURIComponent(ref));

  if (!request) notFound();

  const totalUnits = request.items.reduce((sum, item) => sum + item.quantity, 0);
  const justSubmitted = request.status === "SUBMITTED";
  const quoteBy = new Date(request.createdAt.getTime() + 24 * 60 * 60 * 1000);
  const shippingLabel =
    SHIPPING_PREFERENCE_COPY[request.shippingPreference as ShippingPreference].label;

  return (
    <>
      <SiteHeader />

      <main data-clarity-mask="true" className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          {justSubmitted && <SuccessMark />}
          <p className="eyebrow">{justSubmitted ? "Request filed" : "Request"}</p>
          <h1 className="display mt-4 text-3xl sm:text-4xl">
            {justSubmitted ? "We've got it." : "Your request"}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-ink-muted">
            {justSubmitted ? (
              <>
                Our sourcing team is on this now. Expect an itemised quote at{" "}
                <span className="font-medium text-ink">{request.contactEmail}</span> within 24
                hours. Keep the reference below — it&rsquo;s how you track this.
              </>
            ) : (
              <>
                Current status for this request. We&rsquo;ll email{" "}
                <span className="font-medium text-ink">{request.contactEmail}</span> whenever it
                moves.
              </>
            )}
          </p>
          {justSubmitted && (
            <p className="mt-5 text-base font-medium text-ink">
              {request.items.length} {request.items.length === 1 ? "product" : "products"} ·{" "}
              {totalUnits.toLocaleString("en-US")} {totalUnits === 1 ? "unit" : "units"} to{" "}
              {countryName(request.destinationCountry)} · {shippingLabel}
            </p>
          )}
        </div>

        {/* The reference, given the weight it deserves. */}
        <div
          className="rise-in mt-9 inline-flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border border-hairline bg-surface px-6 py-5 shadow-card"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <div>
            <p className="eyebrow">Your reference</p>
            <p className="mt-1.5 font-mono text-2xl font-medium tracking-[0.06em] text-ink">
              {request.ref}
            </p>
          </div>
          <CopyReference value={request.ref} />
        </div>

        {justSubmitted && (
          <section aria-labelledby="next-heading" className="mt-12 max-w-2xl">
            <h2 id="next-heading" className="eyebrow">
              What happens next
            </h2>
            <ol className="mt-4 divide-y divide-hairline rounded-md border border-hairline bg-surface shadow-card">
              {[
                ["Now", "Our team reads your links and media and finds who actually makes each product."],
                [
                  `By ${DEADLINE_FORMAT.format(quoteBy)}`,
                  `An itemised quote lands at ${request.contactEmail}, line by line.`,
                ],
                ["Then", "You approve it or walk away. Nothing is charged until you say yes."],
              ].map(([when, what], index) => (
                <li
                  key={when}
                  className="rise-in flex gap-4 px-4 py-3.5"
                  style={{ "--i": index + 2 } as React.CSSProperties}
                >
                  <span className="w-32 shrink-0 font-mono text-xs uppercase tracking-[0.14em] text-ink-muted sm:w-44">
                    {when}
                  </span>
                  <span className="text-sm text-ink">{what}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          {/* ---- What we're sourcing --------------------------- */}
          <section aria-labelledby="lines-heading">
            <h2 id="lines-heading" className="eyebrow">
              What we&rsquo;re sourcing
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
                    {item.sourceMarketplace && (
                      <Row
                        label="Source"
                        value={
                          <span className="font-mono text-sm">
                            {item.sourceMarketplace}
                            {item.sourceItemId ? ` · ${item.sourceItemId}` : ""}
                          </span>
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
                            {formatCents(item.targetPriceCents)} per unit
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
                            <div className="size-16 overflow-hidden rounded-sm border border-hairline bg-surface-sunk">
                              {attachment.kind === "PHOTO" ? (
                                <Image
                                  src={`/api/uploads/${attachment.storageKey}`}
                                  alt={attachment.originalName}
                                  width={64}
                                  height={64}
                                  unoptimized
                                  className="size-full object-cover"
                                />
                              ) : (
                                <div className="grid size-full place-items-center">
                                  <Film className="size-5 text-ink-muted" aria-hidden />
                                </div>
                              )}
                            </div>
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
                <p className="eyebrow">Your notes</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                  {request.notes}
                </p>
              </div>
            )}
          </section>

          {/* ---- Status + shipping ----------------------------- */}
          <div className="space-y-10">
            <section aria-labelledby="status-heading">
              <h2 id="status-heading" className="eyebrow">
                Where it is
              </h2>
              <div className="mt-5">
                <StatusTimeline status={request.status as RequestStatus} />
              </div>
            </section>

            <section aria-labelledby="shipment-heading">
              <h2 id="shipment-heading" className="eyebrow">
                Shipment
              </h2>
              <div className="mt-3 rounded-md border border-hairline bg-surface px-4 py-2 shadow-card">
                <Row label="Origin" value="China" />
                <Row label="Destination" value={countryName(request.destinationCountry)} />
                <Row
                  label="Method"
                  value={shippingLabel}
                />
                <Row label="Lines" value={request.items.length} />
                <Row
                  label="Units"
                  value={
                    <span className="font-mono tabular-nums">
                      {totalUnits.toLocaleString("en-US")}
                    </span>
                  }
                />
              </div>
            </section>

            <section className="rounded-md border border-hairline bg-surface p-5 shadow-card">
              <Mail className="size-5 text-ink" aria-hidden />
              <h2 className="mt-3 font-display text-base font-bold text-ink">
                Something to add?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Reply to the confirmation email with your reference and it reaches the person
                handling this request.
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
