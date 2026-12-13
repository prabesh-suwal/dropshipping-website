import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The fulfilment route, with the request's current position marked.
 *
 * Phase 1 only ever reaches "Quotation sent" — the later stages are shown
 * greyed rather than hidden, because a buyer deciding whether to trust us with
 * a container wants to see the whole route up front.
 */

export type RequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "IN_REVIEW"
  | "QUOTED"
  | "APPROVED"
  | "CANCELLED";

const STAGES = [
  { key: "received", label: "Request received", detail: "We have your details and media." },
  { key: "sourcing", label: "Sourcing", detail: "Identifying and vetting suppliers." },
  { key: "quoted", label: "Quotation sent", detail: "Itemised price, valid for a stated period." },
  { key: "purchased", label: "Approved and purchased", detail: "Goods bought and heading to our warehouse." },
  { key: "inspected", label: "Inspected and packed", detail: "Checked against your spec, photographed." },
  { key: "shipped", label: "Shipped", detail: "In transit with tracking." },
] as const;

/** How far along the route each status sits. */
const REACHED: Record<RequestStatus, number> = {
  DRAFT: 0,
  SUBMITTED: 1,
  IN_REVIEW: 2,
  QUOTED: 3,
  APPROVED: 4,
  CANCELLED: 1,
};

export function StatusTimeline({ status }: { status: RequestStatus }) {
  const reached = REACHED[status];
  const cancelled = status === "CANCELLED";

  return (
    <ol className="relative">
      {STAGES.map((stage, index) => {
        const done = index < reached - 1;
        const current = index === reached - 1 && !cancelled;
        const last = index === STAGES.length - 1;

        return (
          <li
            key={stage.key}
            className="rise-in relative flex gap-4 pb-6 last:pb-0"
            style={{ "--i": index } as React.CSSProperties}
          >
            {!last && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-[11px] top-6 h-[calc(100%-1rem)] w-px",
                  done ? "fill-down bg-cleared/40" : "bg-hairline",
                )}
              />
            )}

            <span
              aria-hidden
              className={cn(
                "relative z-10 mt-0.5 grid size-[23px] shrink-0 place-items-center rounded-full border-2 bg-surface",
                done
                  ? "border-cleared bg-cleared"
                  : current
                    ? "border-ink"
                    : "border-hairline-strong",
              )}
            >
              {done ? (
                <Check className="pop-in size-3 text-paper" strokeWidth={3} />
              ) : current ? (
                <>
                  <span className="size-2 rounded-full bg-ink" />
                  <span
                    aria-hidden
                    className="absolute inset-[-2px] animate-ping rounded-full border-2 border-ink opacity-25"
                  />
                </>
              ) : null}
            </span>

            <div className="min-w-0 pt-0.5">
              <p
                className={cn(
                  "text-base font-medium",
                  done || current ? "text-ink" : "text-ink-faint",
                )}
              >
                {stage.label}
                {current && (
                  <span className="ml-2 rounded-full bg-surface-sunk px-2 py-[2px] font-mono text-xs uppercase tracking-[0.14em] text-ink-soft">
                    In progress
                  </span>
                )}
              </p>
              <p
                className={cn(
                  "mt-0.5 text-sm",
                  done || current ? "text-ink-muted" : "text-ink-faint",
                )}
              >
                {stage.detail}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
