"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Trash2, TriangleAlert } from "lucide-react";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { DraftItem } from "@/lib/draft";
import { parseProductLink } from "@/lib/sourcing/parse-link";
import { AttachmentPicker } from "./attachment-picker";

interface ItemCardProps {
  item: DraftItem;
  index: number;
  canRemove: boolean;
  canCollapse: boolean;
  errors: Record<string, string>;
  onChange: (next: DraftItem) => void;
  onRemove: () => void;
}

const QUANTITY_PRESETS = ["10", "50", "100", "500", "1000"];

function summaryFor(item: DraftItem): string {
  if (item.title.trim()) return item.title.trim();
  if (item.sourceUrl.trim()) {
    const parsed = parseProductLink(item.sourceUrl);
    if (parsed.valid) return parsed.marketplaceLabel || item.sourceUrl.trim();
    return item.sourceUrl.trim();
  }
  if (item.description.trim()) {
    const text = item.description.trim();
    return text.length > 60 ? `${text.slice(0, 60)}…` : text;
  }
  return "Not described yet";
}

export function ItemCard({
  item,
  index,
  canRemove,
  canCollapse,
  errors,
  onChange,
  onRemove,
}: ItemCardProps) {
  const [open, setOpen] = useState(true);

  const parsed = useMemo(
    () => (item.sourceUrl.trim() ? parseProductLink(item.sourceUrl) : null),
    [item.sourceUrl],
  );

  const recognised = Boolean(parsed?.valid && parsed.marketplace !== "other");
  const prefix = `items.${index}`;
  const hasError = Object.keys(errors).some((key) => key.startsWith(`${prefix}.`));
  const effectiveOpen = open || hasError;

  // Details stay tucked away unless the buyer has already filled one in, or
  // one of them is what a validation error is pointing at (a description can
  // stand in for a link and photo, so its error must be visible).
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailCount = [item.title, item.description, item.targetPrice, item.variations].filter(
    (value) => value.trim(),
  ).length;
  const detailsHaveError = ["title", "description", "targetPriceCents", "variations"].some(
    (key) => errors[`${prefix}.${key}`],
  );
  const detailsOpenEffective = detailsOpen || detailsHaveError;

  function set<K extends keyof DraftItem>(key: K, value: DraftItem[K]) {
    onChange({ ...item, [key]: value });
  }

  function setSourceUrl(value: string) {
    const next = value.trim() ? parseProductLink(value) : null;
    onChange({
      ...item,
      sourceUrl: value,
      sourceMarketplace: next?.valid ? next.marketplace : undefined,
      sourceItemId: next?.itemId ?? undefined,
    });
  }

  return (
    <article className="overflow-hidden rounded-md bg-surface shadow-card">
      <header className="flex items-center justify-between gap-3 border-b border-hairline bg-surface-sunk px-4 py-2.5">
        <button
          type="button"
          onClick={() => canCollapse && setOpen((value) => !value)}
          aria-expanded={effectiveOpen}
          className="flex min-h-11 min-w-0 items-center gap-2.5 text-left"
        >
          {canCollapse && (
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-ink-muted transition-transform duration-200",
                effectiveOpen && "rotate-180",
              )}
              aria-hidden
            />
          )}
          <span className="font-display text-base font-bold text-ink">
            Product {index + 1}
          </span>
          {recognised && (
            <span className="flex items-center gap-1 rounded-full bg-cleared-wash px-2 py-[3px] font-mono text-xs uppercase tracking-[0.14em] text-cleared">
              <Check className="size-2.5" aria-hidden />
              {parsed?.marketplaceLabel}
              {parsed?.itemId ? ` · ${parsed.itemId}` : ""}
            </span>
          )}
        </button>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-3 text-xs text-ink-muted transition-colors hover:bg-flag-wash hover:text-flag"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Remove
          </button>
        )}
      </header>

      {effectiveOpen ? (
        <div className="space-y-5 p-4 sm:p-5">
          <Field
            label="Product link"
            optional
            hint="From 1688, Taobao, Tmall, Alibaba, AliExpress, JD or anywhere else."
            error={errors[`${prefix}.sourceUrl`]}
          >
            {({ id, invalid, describedBy }) => (
              <TextInput
                id={id}
                type="url"
                inputMode="url"
                mono
                autoComplete="off"
                spellCheck={false}
                invalid={invalid}
                aria-describedby={describedBy}
                value={item.sourceUrl}
                onChange={(event) => setSourceUrl(event.target.value)}
                placeholder="detail.1688.com/offer/681234567890.html"
                className={cn(recognised && "border-cleared/40")}
              />
            )}
          </Field>

          <AttachmentPicker
            attachments={item.attachments}
            onChange={(attachments) => set("attachments", attachments)}
          />

          <Field label="Quantity" error={errors[`${prefix}.quantity`]}>
            {({ id, invalid, describedBy }) => (
              <div>
                <TextInput
                  id={id}
                  type="text"
                  inputMode="numeric"
                  mono
                  invalid={invalid}
                  aria-describedby={describedBy}
                  value={item.quantity}
                  onChange={(event) => set("quantity", event.target.value)}
                  placeholder="100"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUANTITY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => set("quantity", preset)}
                      className={cn(
                        "inline-flex min-h-11 items-center rounded-full border px-4 font-mono text-xs tabular-nums transition-colors",
                        item.quantity === preset
                          ? "border-ink bg-ink text-paper"
                          : "border-hairline-strong text-ink-muted hover:border-ink-faint hover:text-ink",
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Field>

          {/* Everything above is what a quote can't start without. The rest
              sharpens it, so it waits behind one tap instead of making the
              card look like a six-field form. */}
          <div className="border-t border-hairline pt-1">
            <button
              type="button"
              onClick={() => setDetailsOpen((value) => !value)}
              aria-expanded={detailsOpenEffective}
              aria-controls={`${prefix}-details`}
              className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
            >
              <span>
                <span className="block text-sm font-medium text-ink">
                  {detailsOpenEffective ? "Details" : "Add details"}
                  <span className="ml-2 text-xs font-normal text-ink-faint">Optional</span>
                </span>
                {!detailsOpenEffective && (
                  <span className="block text-xs text-ink-muted">
                    {detailCount > 0
                      ? `${detailCount} added — name, specification, price, variations`
                      : "Name, specification, target price, variations"}
                  </span>
                )}
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-ink-muted transition-transform duration-200",
                  detailsOpenEffective && "rotate-180",
                )}
                aria-hidden
              />
            </button>

            {detailsOpenEffective && (
              <div id={`${prefix}-details`} className="mt-3 space-y-5">
            <Field
              label="What is it?"
              optional
              hint="A name helps us search. Skip it if the link or photo says it all."
              error={errors[`${prefix}.title`]}
            >
              {({ id, invalid, describedBy }) => (
                <TextInput
                  id={id}
                  invalid={invalid}
                  aria-describedby={describedBy}
                  value={item.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder="Matte black ceramic mug, 350ml"
                  className="text-base"
                />
              )}
            </Field>

            <Field
              label="Specification and requirements"
              optional
              hint="Material, finish, packaging, certification, branding — anything a supplier must match."
              error={errors[`${prefix}.description`]}
            >
              {({ id, invalid, describedBy }) => (
                <TextArea
                  id={id}
                  invalid={invalid}
                  aria-describedby={describedBy}
                  value={item.description}
                  onChange={(event) => set("description", event.target.value)}
                  placeholder="Food-safe glaze, no logo, individually boxed. Needs FDA compliance for US import."
                />
              )}
            </Field>

            <Field
              label="Target price per unit"
              optional
              hint="In USD. Tells us what to aim for when negotiating."
              error={errors[`${prefix}.targetPriceCents`]}
            >
              {({ id, invalid, describedBy }) => (
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-faint">
                    $
                  </span>
                  <TextInput
                    id={id}
                    type="text"
                    inputMode="decimal"
                    mono
                    invalid={invalid}
                    aria-describedby={describedBy}
                    value={item.targetPrice}
                    onChange={(event) => set("targetPrice", event.target.value)}
                    placeholder="8.00"
                    className="pl-7"
                  />
                </div>
              )}
            </Field>

            <Field
              label="Variations"
              optional
              hint="Sizes, colours or models, and how many of each."
              error={errors[`${prefix}.variations`]}
            >
              {({ id, invalid, describedBy }) => (
                <TextInput
                  id={id}
                  invalid={invalid}
                  aria-describedby={describedBy}
                  value={item.variations}
                  onChange={(event) => set("variations", event.target.value)}
                  placeholder="60 black, 40 sand"
                  className="text-base"
                />
              )}
            </Field>
              </div>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-11 w-full items-center justify-between gap-4 px-4 py-3 text-left"
        >
          <span className="flex min-w-0 items-center gap-2">
            {hasError && <TriangleAlert className="size-3.5 shrink-0 text-flag" aria-hidden />}
            <span className="truncate text-sm text-ink-muted">{summaryFor(item)}</span>
          </span>
          <span className="shrink-0 font-mono text-xs tabular-nums text-ink-faint">
            ×{Number(item.quantity) || 0}
          </span>
        </button>
      )}
    </article>
  );
}
