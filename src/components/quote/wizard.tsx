"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Plus, TriangleAlert } from "lucide-react";
import type { ZodSafeParseResult } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { COUNTRIES, COUNTRY_REGIONS } from "@/lib/countries";
import {
  clearDraft,
  emptyDraft,
  loadDraft,
  newItem,
  saveDraft,
  type Draft,
  type DraftItem,
} from "@/lib/draft";
import { draftToPayload } from "@/lib/quote-payload";
import {
  MAX_ITEMS,
  SHIPPING_PREFERENCES,
  SHIPPING_PREFERENCE_COPY,
  contactStepSchema,
  itemsStepSchema,
  shippingStepSchema,
  submitRequestSchema,
  type ShippingPreference,
} from "@/lib/validation/request";
import { ItemCard } from "./item-card";
import { RequestSummary } from "./request-summary";

const STEPS = [
  { label: "Products", blurb: "What you want us to source" },
  { label: "Destination", blurb: "Where it needs to land" },
  { label: "Contact", blurb: "Where to send the quote" },
] as const;

type Errors = Record<string, string>;

/** Flattens Zod issues to `items.0.quantity` style keys the fields look up. */
function collectErrors(result: ZodSafeParseResult<unknown>): Errors {
  if (result.success) return {};

  const errors: Errors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".");
    // First issue per field wins — later ones are usually knock-on effects.
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

export function QuoteWizard() {
  const router = useRouter();

  // Read straight from localStorage in the initialiser. This component is
  // loaded client-side only (see wizard-loader), so there is no server render
  // to mismatch and no need to hydrate through an effect.
  const [draft, setDraft] = useState<Draft>(() => loadDraft() ?? emptyDraft());
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  // A step change swaps the whole panel, so start the new one at the top.
  // Done here rather than in the click handler because a smooth scroll begun
  // before React re-renders gets cancelled by the height change.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    window.scrollTo({ top: 0 });
  }, [step]);

  // Validation failures are useless if they happen off-screen: the buyer
  // presses Continue at the foot of the page and nothing appears to change.
  // Put them on the first field that is actually wrong.
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;

    const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!firstInvalid) return;

    firstInvalid.scrollIntoView({ block: "center" });
    firstInvalid.focus({ preventScroll: true });
  }, [errors]);

  const payload = useMemo(() => draftToPayload(draft), [draft]);

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function updateItem(index: number, next: DraftItem) {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, i) => (i === index ? next : item)),
    }));
  }

  function addItem() {
    setDraft((current) =>
      current.items.length < MAX_ITEMS
        ? { ...current, items: [...current.items, newItem()] }
        : current,
    );
  }

  function removeItem(index: number) {
    setDraft((current) => ({
      ...current,
      items: current.items.filter((_, i) => i !== index),
    }));
    setErrors({});
  }

  function validateStep(target: number): Errors {
    if (target === 0) return collectErrors(itemsStepSchema.safeParse({ items: payload.items }));
    if (target === 1) return collectErrors(shippingStepSchema.safeParse(payload));
    return collectErrors(contactStepSchema.safeParse(payload));
  }

  function goNext() {
    const found = validateStep(step);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function goBack() {
    setErrors({});
    setStep((current) => Math.max(current - 1, 0));
  }

  async function submit() {
    const result = submitRequestSchema.safeParse(payload);
    const found = collectErrors(result);
    if (!result.success) {
      setErrors(found);
      // Send the buyer to the step that actually has the problem.
      const firstKey = Object.keys(found)[0] ?? "";
      if (firstKey.startsWith("items")) setStep(0);
      else if (firstKey.startsWith("destination") || firstKey === "shippingPreference") setStep(1);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body?.error ?? "We could not file that request.");
      }

      clearDraft();
      router.push(`/quote/${body.ref}`);
    } catch (error) {
      setSubmitting(false);
      setSubmitError(
        error instanceof Error ? error.message : "We could not file that request. Try again.",
      );
    }
  }

  const itemErrorCount = Object.keys(errors).filter((key) => key.startsWith("items")).length;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
      <div>
        {/* ---- Step rail ---------------------------------------- */}
        <ol className="flex flex-wrap gap-x-8 gap-y-3 border-b border-hairline pb-5">
          {STEPS.map((entry, index) => {
            const state = index === step ? "current" : index < step ? "done" : "upcoming";
            return (
              <li key={entry.label} className="flex items-baseline gap-2.5">
                <span
                  className={cn(
                    "font-mono text-[0.6875rem] tracking-[0.16em]",
                    state === "current"
                      ? "text-cargo"
                      : state === "done"
                        ? "text-cleared"
                        : "text-ink-faint",
                  )}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className={cn(
                    "text-sm font-medium",
                    state === "upcoming" ? "text-ink-faint" : "text-ink",
                  )}
                >
                  {entry.label}
                </span>
              </li>
            );
          })}
        </ol>

        <header className="mt-8">
          <h1 className="display text-[1.875rem] sm:text-[2.25rem]">{STEPS[step].label}</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-muted">{STEPS[step].blurb}</p>
        </header>

        {/* ---- Step 1: products --------------------------------- */}
        {step === 0 && (
          <div className="mt-8 space-y-5">
            {itemErrorCount > 0 && (
              <p className="flex items-start gap-2 rounded-[7px] border border-flag/30 bg-flag-wash px-4 py-3 text-[0.875rem] text-flag">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                Each line needs a link, a photo or video, or a description — and a quantity of at
                least 1.
              </p>
            )}

            {draft.items.map((item, index) => (
              <ItemCard
                key={item.key}
                item={item}
                index={index}
                canRemove={draft.items.length > 1}
                errors={errors}
                onChange={(next) => updateItem(index, next)}
                onRemove={() => removeItem(index)}
              />
            ))}

            {draft.items.length < MAX_ITEMS ? (
              <button
                type="button"
                onClick={addItem}
                className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-hairline-strong bg-surface/50 px-4 py-4 text-[0.875rem] font-medium text-ink-muted transition-colors hover:border-ink-faint hover:bg-surface hover:text-ink"
              >
                <Plus className="size-4" aria-hidden />
                Add another product
              </button>
            ) : (
              <p className="text-center text-[0.8125rem] text-ink-faint">
                That&rsquo;s {MAX_ITEMS} products — the most we take in one request. Send the rest
                as a second one.
              </p>
            )}
          </div>
        )}

        {/* ---- Step 2: destination ------------------------------ */}
        {step === 1 && (
          <div className="mt-8 space-y-7">
            <Field
              label="Destination country"
              hint="Freight cost and duties depend on where this lands."
              error={errors.destinationCountry}
            >
              {({ id, invalid, describedBy }) => (
                <Select
                  id={id}
                  invalid={invalid}
                  aria-describedby={describedBy}
                  value={draft.destinationCountry}
                  onChange={(event) => update({ destinationCountry: event.target.value })}
                >
                  <option value="">Choose a country</option>
                  {COUNTRY_REGIONS.map((region) => (
                    <optgroup key={region} label={region}>
                      {COUNTRIES.filter((country) => country.region === region).map((country) => (
                        <option key={country.code} value={country.code}>
                          {country.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              )}
            </Field>

            <fieldset>
              <legend className="text-[0.8125rem] font-medium text-ink">Shipping method</legend>
              <p className="mt-1 text-[0.8125rem] text-ink-muted">
                Not sure? Leave it on &ldquo;Advise me&rdquo; and we&rsquo;ll price the sensible
                options.
              </p>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {SHIPPING_PREFERENCES.map((preference) => {
                  const copy = SHIPPING_PREFERENCE_COPY[preference];
                  const selected = draft.shippingPreference === preference;
                  return (
                    <label
                      key={preference}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-[8px] border bg-surface px-4 py-3 transition-colors",
                        selected
                          ? "border-cargo bg-cargo-wash/50"
                          : "border-hairline-strong hover:border-ink-faint",
                      )}
                    >
                      <input
                        type="radio"
                        name="shippingPreference"
                        value={preference}
                        checked={selected}
                        onChange={() =>
                          update({ shippingPreference: preference as ShippingPreference })
                        }
                        className="mt-1 size-4 shrink-0 accent-[var(--color-cargo)]"
                      />
                      <span className="min-w-0">
                        <span className="block text-[0.9375rem] font-medium text-ink">
                          {copy.label}
                        </span>
                        <span className="mt-0.5 block text-[0.8125rem] text-ink-muted">
                          {copy.detail}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <Field
              label="Anything else we should know"
              optional
              hint="Deadlines, branding, packaging, customs requirements, a budget ceiling."
              error={errors.notes}
            >
              {({ id, invalid, describedBy }) => (
                <TextArea
                  id={id}
                  invalid={invalid}
                  aria-describedby={describedBy}
                  value={draft.notes}
                  onChange={(event) => update({ notes: event.target.value })}
                  placeholder="Needs to clear customs before 20 February. Retail packaging, no HAMROCARGO branding."
                />
              )}
            </Field>
          </div>
        )}

        {/* ---- Step 3: contact ---------------------------------- */}
        {step === 2 && (
          <div className="mt-8 space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Your name" error={errors.contactName}>
                {({ id, invalid, describedBy }) => (
                  <TextInput
                    id={id}
                    autoComplete="name"
                    invalid={invalid}
                    aria-describedby={describedBy}
                    value={draft.contactName}
                    onChange={(event) => update({ contactName: event.target.value })}
                    placeholder="Prabesh Suwal"
                    className="text-[0.9375rem]"
                  />
                )}
              </Field>

              <Field label="Company" optional error={errors.company}>
                {({ id, invalid, describedBy }) => (
                  <TextInput
                    id={id}
                    autoComplete="organization"
                    invalid={invalid}
                    aria-describedby={describedBy}
                    value={draft.company}
                    onChange={(event) => update({ company: event.target.value })}
                    placeholder="Everest Trading"
                    className="text-[0.9375rem]"
                  />
                )}
              </Field>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field
                label="Email"
                hint="Your quote and tracking reference go here."
                error={errors.contactEmail}
              >
                {({ id, invalid, describedBy }) => (
                  <TextInput
                    id={id}
                    type="email"
                    autoComplete="email"
                    invalid={invalid}
                    aria-describedby={describedBy}
                    value={draft.contactEmail}
                    onChange={(event) => update({ contactEmail: event.target.value })}
                    placeholder="you@company.com"
                    className="text-[0.9375rem]"
                  />
                )}
              </Field>

              <Field label="Phone or WhatsApp" optional error={errors.phone}>
                {({ id, invalid, describedBy }) => (
                  <TextInput
                    id={id}
                    type="tel"
                    autoComplete="tel"
                    invalid={invalid}
                    aria-describedby={describedBy}
                    value={draft.phone}
                    onChange={(event) => update({ phone: event.target.value })}
                    placeholder="+977 98 0000 0000"
                    className="text-[0.9375rem]"
                  />
                )}
              </Field>
            </div>

            <p className="rounded-[7px] border border-hairline bg-surface px-4 py-3.5 text-[0.8125rem] leading-relaxed text-ink-muted">
              We use these details to quote this request and nothing else. No account is created
              and nothing is charged — you&rsquo;ll get an itemised quote to approve or walk away
              from.
            </p>

            {submitError && (
              <p className="flex items-start gap-2 rounded-[7px] border border-flag/30 bg-flag-wash px-4 py-3 text-[0.875rem] text-flag">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {submitError}
              </p>
            )}
          </div>
        )}

        {/* ---- Navigation --------------------------------------- */}
        <div className="mt-10 flex items-center justify-between gap-4 border-t border-hairline pt-6">
          {step > 0 ? (
            <Button variant="ghost" onClick={goBack} disabled={submitting}>
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </Button>
          ) : (
            <span />
          )}

          {step < STEPS.length - 1 ? (
            <Button size="lg" onClick={goNext}>
              Continue
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : (
            <Button size="lg" onClick={submit} disabled={submitting}>
              {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {submitting ? "Filing your request" : "Send this request"}
            </Button>
          )}
        </div>
      </div>

      <RequestSummary draft={draft} />
    </div>
  );
}
