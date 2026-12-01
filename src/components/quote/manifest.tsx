"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ParsedLink } from "@/lib/sourcing/parse-link";

/**
 * The signature element: a shipping-document view of the request that writes
 * itself as the buyer types. It is the link parser made visible — the product
 * proving, before anyone signs up, that it recognised what they sent.
 */

interface ManifestProps {
  parsed: ParsedLink | null;
  photos: number;
  videos: number;
  uploading: boolean;
}

function Row({
  label,
  children,
  muted,
  className,
}: {
  label: string;
  children: React.ReactNode;
  muted?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline gap-4 py-[7px]", className)}>
      <span className="w-[5.5rem] shrink-0 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ink-faint">
        {label}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 font-mono text-[0.75rem] tabular-nums",
          muted ? "text-ink-faint" : "text-ink",
        )}
      >
        {children}
      </span>
    </div>
  );
}

function mediaSummary(photos: number, videos: number): string | null {
  const parts: string[] = [];
  if (photos) parts.push(`${photos} photo${photos === 1 ? "" : "s"}`);
  if (videos) parts.push(`${videos} video${videos === 1 ? "" : "s"}`);
  return parts.length ? parts.join(" · ") : null;
}

export function Manifest({ parsed, photos, videos, uploading }: ManifestProps) {
  const recognised = Boolean(parsed?.valid && parsed.marketplace !== "other");
  const hasSource = Boolean(parsed?.valid);
  const media = mediaSummary(photos, videos);
  const started = hasSource || Boolean(media) || uploading;

  return (
    <aside
      aria-label="Request manifest"
      className="overflow-hidden rounded-[12px] border border-hairline bg-surface shadow-lift lg:sticky lg:top-24"
    >
      {/* Document header */}
      <header className="flex items-center justify-between border-b border-hairline bg-surface-sunk px-5 py-3.5">
        <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-soft">
          Sourcing manifest
        </span>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full px-2 py-[3px] font-mono text-[0.5625rem] uppercase tracking-[0.14em] transition-colors",
            started ? "bg-cargo-wash text-cargo-deep" : "bg-surface text-ink-faint",
          )}
        >
          <span
            className={cn(
              "size-1.5 rounded-full",
              started ? "bg-cargo" : "bg-ink-faint/50",
            )}
            aria-hidden
          />
          {started ? "Drafting" : "Awaiting input"}
        </span>
      </header>

      <div className="px-5 py-3">
        {/* The format itself, until a real reference is assigned on submit. */}
        <Row label="Ref" muted>
          HC-YYYY-<span className="tracking-[0.18em]">······</span>
        </Row>
        <Row label="Origin">China</Row>
        <Row label="Destination" muted>
          Set in step 2
        </Row>
      </div>

      {/* Line item 01 */}
      <div className="border-t border-hairline px-5 py-3">
        <div className="flex items-center justify-between pb-1">
          <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-soft">
            Line 01
          </span>
          {recognised && (
            <span
              key={parsed?.marketplace}
              className="animate-stamp flex items-center gap-1 rounded-full bg-cleared-wash px-2 py-[3px] font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-cleared"
            >
              <Check className="size-2.5" aria-hidden />
              Source recognised
            </span>
          )}
        </div>

        {hasSource ? (
          <div key={parsed?.url} className="animate-stamp">
            <Row label="Source">{parsed?.marketplaceLabel}</Row>
            {parsed?.itemId ? (
              <Row label="Item ID">{parsed.itemId}</Row>
            ) : parsed?.shareLink ? (
              <Row label="Item ID" muted>
                Share link — we&rsquo;ll open it
              </Row>
            ) : null}
            <Row label="URL" muted>
              <span className="block truncate">{parsed?.host}</span>
            </Row>
          </div>
        ) : (
          <Row label="Source" muted>
            Paste a link, or add a photo
          </Row>
        )}

        <Row label="Media" muted={!media}>
          {media ? (
            <span key={media} className="animate-stamp inline-block text-ink">
              {media}
            </span>
          ) : uploading ? (
            "Uploading…"
          ) : (
            "None attached"
          )}
        </Row>

        <Row label="Quantity" muted>
          Set in step 1
        </Row>
      </div>

      {/* What happens next — the promise, stated plainly. */}
      <footer className="border-t border-hairline bg-surface-sunk px-5 py-4">
        <p className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ink-faint">
          What happens next
        </p>
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink-muted">
          We source this from verified suppliers and send back a quote broken down line by line —
          goods, domestic freight, inspection, shipping and our fee, separately.
        </p>
      </footer>
    </aside>
  );
}
