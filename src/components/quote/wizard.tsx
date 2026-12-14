"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, TriangleAlert } from "lucide-react";
import type { ZodSafeParseResult } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { COUNTRIES, COUNTRY_REGIONS, countryName } from "@/lib/countries";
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
  const totalUnits = draft.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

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

  function goTo(index: number) {
    if (index >= step) return;
    setErrors({});
    setStep(index);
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
    <div data-clarity-mask="true" className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
      <div>
        {/* ---- Step rail ---------------------------------------- */}
        <nav aria-label="Progress" className="border-b border-hairline pb-6">
          <div className="flex items-baseline justify-between">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
              Step {step + 1} of {STEPS.length}
            </p>
            <p className="font-mono text-xs tabular-nums text-ink-faint">
              {Math.round(((step + 1) / STEPS.length) * 100)}%
            </p>
          </div>

          <div
            className="mt-3 h-1 overflow-hidden rounded-full bg-hairline"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
            aria-valuenow={step + 1}
            aria-label="Request progress"
          >
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-500 ease-out"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>

          <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-3">
            {STEPS.map((entry, index) => {
              const state = index === step ? "current" : index < step ? "done" : "upcoming";
              const clickable = index < step;

              return (
                <li key={entry.label} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => clickable && goTo(index)}
                    disabled={!clickable}
                    className={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors",
                      clickable && "hover:bg-surface-sunk",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-full border-2 font-mono text-xs transition-colors",
                        state === "done"
                          ? "border-ink bg-ink text-paper"
                          : state === "current"
                            ? "border-ink bg-surface-sunk text-ink"
                            : "border-hairline-strong text-ink-faint",
                      )}
                    >
                      {state === "done" ? <Check className="pop-in size-3.5" /> : index + 1}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block text-sm font-medium",
                          state === "upcoming" ? "text-ink-faint" : "text-ink",
                        )}
                      >
                        {entry.label}
                      </span>
                      <span className="hidden text-xs text-ink-faint md:block">
                        {entry.blurb}
                      </span>
                    </span>
                  </button>

                  {index < STEPS.length - 1 && (
                    <span className="hidden h-px w-8 bg-hairline sm:block" aria-hidden />
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <header key={step} className="rise-in mt-8">
          <h2 className="display text-3xl sm:text-4xl">{STEPS[step].label}</h2>
          <p className="mt-2 text-base text-ink-muted">{STEPS[step].blurb}</p>
        </header>

        {/* ---- Step 1: products --------------------------------- */}
        {step === 0 && (
          <div className="rise-in mt-8 space-y-5" style={{ "--i": 1 } as React.CSSProperties}>
            {itemErrorCount > 0 && (
              <p className="flex items-start gap-2 rounded-sm border border-flag/30 bg-flag-wash px-4 py-3 text-sm text-flag">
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
                canCollapse={draft.items.length > 1}
                errors={errors}
                onChange={(next) => updateItem(index, next)}
                onRemove={() => removeItem(index)}
              />
            ))}

            {draft.items.length < MAX_ITEMS ? (
              <button
                type="button"
                onClick={addItem}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-hairline-strong bg-surface/50 px-4 py-4 text-sm font-medium text-ink-muted transition-colors hover:border-ink-faint hover:bg-surface hover:text-ink"
              >
                <Plus className="size-4" aria-hidden />
                Add another product
              </button>
            ) : (
              <p className="text-center text-sm text-ink-faint">
                That&rsquo;s {MAX_ITEMS} products — the most we take in one request. Send the rest
                as a second one.
              </p>
            )}
          </div>
        )}

        {/* ---- Step 2: destination ------------------------------ */}
        {step === 1 && (
          <div className="rise-in mt-8 space-y-7" style={{ "--i": 1 } as React.CSSProperties}>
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
              <legend className="text-sm font-medium text-ink">Shipping method</legend>
              <p className="mt-1 text-sm text-ink-muted">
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
                        "flex cursor-pointer items-start gap-3 rounded-md border bg-surface px-4 py-3 transition-colors",
                        selected
                          ? "border-ink bg-surface-sunk/50"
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
                        className="mt-1 size-4 shrink-0 accent-[var(--color-ink)]"
                      />
                      <span className="min-w-0">
                        <span className="block text-base font-medium text-ink">
                          {copy.label}
                        </span>
                        <span className="mt-0.5 block text-sm text-ink-muted">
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
                  placeholder="Needs to clear customs before 20 February. Retail packaging, no Droppershub branding."
                />
              )}
            </Field>
          </div>
        )}

        {/* ---- Step 3: contact ---------------------------------- */}
        {step === 2 && (
          <div className="rise-in mt-8 space-y-6" style={{ "--i": 1 } as React.CSSProperties}>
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
                    className="text-base"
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
                    className="text-base"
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
                    className="text-base"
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
                    className="text-base"
                  />
                )}
              </Field>
            </div>

            {/* The last screen before the send: say what is about to be sent,
                so the click is a confirmation and not a leap. */}
            <div className="rounded-md border border-hairline bg-surface px-4 py-3.5">
              <p className="eyebrow">You&rsquo;re sending</p>
              <p className="mt-2 text-base font-medium text-ink">
                {draft.items.length} {draft.items.length === 1 ? "product" : "products"} ·{" "}
                {totalUnits.toLocaleString("en-US")} {totalUnits === 1 ? "unit" : "units"}
                {draft.destinationCountry ? ` to ${countryName(draft.destinationCountry)}` : ""} ·{" "}
                {SHIPPING_PREFERENCE_COPY[draft.shippingPreference].label}
              </p>
            </div>

            <p className="rounded-sm border border-hairline bg-surface px-4 py-3.5 text-sm leading-relaxed text-ink-muted">
              We use these details to quote this request and nothing else. No account is created
              and nothing is charged — you&rsquo;ll get an itemised quote to approve or walk away
              from.
            </p>

            {submitError && (
              <p className="flex items-start gap-2 rounded-sm border border-flag/30 bg-flag-wash px-4 py-3 text-sm text-flag">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {submitError}
              </p>
            )}
          </div>
        )}

        {/* ---- Navigation --------------------------------------- */}
        <div className="sticky bottom-0 z-20 mt-10 border-t border-hairline bg-paper pb-3 pt-5 lg:static">
          <div className="flex items-center justify-between gap-4">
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
      </div>

      <RequestSummary draft={draft} />
    </div>
  );
}
