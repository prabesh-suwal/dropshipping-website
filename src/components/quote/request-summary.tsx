"use client";

import { cn } from "@/lib/cn";
import { countryName } from "@/lib/countries";
import type { Draft } from "@/lib/draft";
import { parseProductLink } from "@/lib/sourcing/parse-link";
import { SHIPPING_PREFERENCE_COPY } from "@/lib/validation/request";

/**
 * The homepage manifest, carried through the wizard so the document the buyer
 * started keeps filling in as they work rather than being replaced by a form.
 */

function Row({
  label,
  value,
  muted,
}: {
  label: string;
  value: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="flex items-baseline gap-3 py-[7px]">
      <span className="w-[4.75rem] shrink-0 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ink-faint">
        {label}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 font-mono text-[0.75rem] tabular-nums",
          muted ? "text-ink-faint" : "text-ink",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function describeItem(item: Draft["items"][number]): string {
  if (item.title.trim()) return item.title.trim();

  if (item.sourceUrl.trim()) {
    const parsed = parseProductLink(item.sourceUrl);
    if (parsed.valid) {
      return parsed.itemId ? `${parsed.marketplaceLabel} · ${parsed.itemId}` : parsed.marketplaceLabel;
    }
  }

  if (item.attachments.length > 0) {
    const photos = item.attachments.filter((a) => a.kind === "PHOTO").length;
    const videos = item.attachments.length - photos;
    const parts = [];
    if (photos) parts.push(`${photos} photo${photos === 1 ? "" : "s"}`);
    if (videos) parts.push(`${videos} video${videos === 1 ? "" : "s"}`);
    return parts.join(" · ");
  }

  if (item.description.trim()) {
    const text = item.description.trim();
    return text.length > 38 ? `${text.slice(0, 38)}…` : text;
  }

  return "Not described yet";
}

export function RequestSummary({ draft }: { draft: Draft }) {
  const totalUnits = draft.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const attachments = draft.items.reduce((sum, item) => sum + item.attachments.length, 0);

  return (
    <aside
      aria-label="Request summary"
      className="overflow-hidden rounded-[12px] border border-hairline bg-surface shadow-card lg:sticky lg:top-24"
    >
      <header className="flex items-center justify-between border-b border-hairline bg-surface-sunk px-4 py-3">
        <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-soft">
          Your request
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-cargo-wash px-2 py-[3px] font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-cargo-deep">
          <span className="size-1.5 rounded-full bg-cargo" aria-hidden />
          Draft
        </span>
      </header>

      <ol className="border-b border-hairline px-4 py-2">
        {draft.items.map((item, index) => (
          <li key={item.key} className="flex items-baseline gap-3 py-[7px]">
            <span className="w-[4.75rem] shrink-0 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ink-faint">
              Line {String(index + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-[0.75rem] text-ink">
                {describeItem(item)}
              </span>
              <span className="font-mono text-[0.6875rem] tabular-nums text-ink-faint">
                ×{Number(item.quantity) || 0}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="px-4 py-2">
        <Row label="Lines" value={draft.items.length} />
        <Row label="Units" value={totalUnits.toLocaleString("en-US")} />
        <Row label="Media" value={attachments || "None"} muted={attachments === 0} />
        <Row
          label="Dest."
          value={draft.destinationCountry ? countryName(draft.destinationCountry) : "Step 2"}
          muted={!draft.destinationCountry}
        />
        <Row
          label="Freight"
          value={SHIPPING_PREFERENCE_COPY[draft.shippingPreference].label}
          muted={draft.shippingPreference === "ADVISE"}
        />
      </div>

      <footer className="border-t border-hairline bg-surface-sunk px-4 py-3.5">
        <p className="text-[0.75rem] leading-relaxed text-ink-muted">
          Saved as you type. You can close this and come back.
        </p>
      </footer>
    </aside>
  );
}
