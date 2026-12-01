"use client";

import { useMemo } from "react";
import { Check, Trash2 } from "lucide-react";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { DraftItem } from "@/lib/draft";
import { parseProductLink } from "@/lib/sourcing/parse-link";
import { AttachmentPicker } from "./attachment-picker";

interface ItemCardProps {
  item: DraftItem;
  index: number;
  canRemove: boolean;
  errors: Record<string, string>;
  onChange: (next: DraftItem) => void;
  onRemove: () => void;
}

const QUANTITY_PRESETS = ["10", "50", "100", "500", "1000"];

export function ItemCard({ item, index, canRemove, errors, onChange, onRemove }: ItemCardProps) {
  const parsed = useMemo(
    () => (item.sourceUrl.trim() ? parseProductLink(item.sourceUrl) : null),
    [item.sourceUrl],
  );

  const recognised = Boolean(parsed?.valid && parsed.marketplace !== "other");
  const prefix = `items.${index}`;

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
    <article className="overflow-hidden rounded-[10px] border border-hairline bg-surface shadow-card">
      <header className="flex items-center justify-between gap-3 border-b border-hairline bg-surface-sunk px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-soft">
            Line {String(index + 1).padStart(2, "0")}
          </span>
          {recognised && (
            <span className="flex items-center gap-1 rounded-full bg-cleared-wash px-2 py-[3px] font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-cleared">
              <Check className="size-2.5" aria-hidden />
              {parsed?.marketplaceLabel}
              {parsed?.itemId ? ` · ${parsed.itemId}` : ""}
            </span>
          )}
        </div>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1.5 rounded-[5px] px-2 py-1 text-[0.75rem] text-ink-muted transition-colors hover:bg-flag-wash hover:text-flag"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Remove
          </button>
        )}
      </header>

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
              className="text-[0.9375rem]"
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

        <div className="grid gap-5 sm:grid-cols-2">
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
                        "rounded-full border px-2.5 py-1 font-mono text-[0.6875rem] tabular-nums transition-colors",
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
        </div>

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
              className="text-[0.9375rem]"
            />
          )}
        </Field>
      </div>

    </article>
  );
}
