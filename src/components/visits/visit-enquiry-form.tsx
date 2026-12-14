"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import {
  MAX_GROUP_SIZE,
  visitEnquirySchema,
} from "@/lib/validation/visit-enquiry";

type Errors = Record<string, string>;

interface Values {
  name: string;
  email: string;
  company: string;
  preferredDates: string;
  groupSize: string;
  notes: string;
  website: string;
}

const EMPTY: Values = {
  name: "",
  email: "",
  company: "",
  preferredDates: "",
  groupSize: "1",
  notes: "",
  website: "",
};

/** Flattens Zod issues to one message per field; the first issue wins. */
function collectErrors(issues: { path: PropertyKey[]; message: string }[]): Errors {
  const errors: Errors = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

export function VisitEnquiryForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // After a failed submit, move focus to the first field that needs attention.
  const errorCount = Object.keys(errors).length;
  useEffect(() => {
    if (errorCount === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errorCount, errors]);

  function update(patch: Partial<Values>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const result = visitEnquirySchema.safeParse(values);
    if (!result.success) {
      setErrors(collectErrors(result.error.issues));
      return;
    }

    setErrors({});
    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/visit-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      const body = await response.json().catch(() => ({}));

      if (response.status === 422 && Array.isArray(body?.issues)) {
        setErrors(collectErrors(body.issues));
        setSubmitting(false);
        return;
      }
      if (!response.ok) throw new Error(body?.error ?? "We could not send that enquiry.");

      router.push(`/china-visits/enquire/${body.ref}`);
    } catch (error) {
      setSubmitting(false);
      setSubmitError(
        error instanceof Error ? error.message : "We could not send that enquiry. Try again.",
      );
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate data-clarity-mask="true" className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Your name" error={errors.name}>
          {({ id, invalid, describedBy }) => (
            <TextInput
              id={id}
              autoComplete="name"
              invalid={invalid}
              aria-describedby={describedBy}
              value={values.name}
              onChange={(event) => update({ name: event.target.value })}
              className="text-base"
            />
          )}
        </Field>

        <Field label="Email" hint="We reply here." error={errors.email}>
          {({ id, invalid, describedBy }) => (
            <TextInput
              id={id}
              type="email"
              autoComplete="email"
              invalid={invalid}
              aria-describedby={describedBy}
              value={values.email}
              onChange={(event) => update({ email: event.target.value })}
              placeholder="you@company.com"
              className="text-base"
            />
          )}
        </Field>
      </div>

      <Field label="Company" optional error={errors.company}>
        {({ id, invalid, describedBy }) => (
          <TextInput
            id={id}
            autoComplete="organization"
            invalid={invalid}
            aria-describedby={describedBy}
            value={values.company}
            onChange={(event) => update({ company: event.target.value })}
            className="text-base"
          />
        )}
      </Field>

      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <Field
          label="Preferred dates or month"
          hint="A rough window is fine, for example “late April”."
          error={errors.preferredDates}
        >
          {({ id, invalid, describedBy }) => (
            <TextInput
              id={id}
              invalid={invalid}
              aria-describedby={describedBy}
              value={values.preferredDates}
              onChange={(event) => update({ preferredDates: event.target.value })}
              className="text-base"
            />
          )}
        </Field>

        <Field label="Group size" error={errors.groupSize}>
          {({ id, invalid, describedBy }) => (
            <TextInput
              id={id}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_GROUP_SIZE}
              invalid={invalid}
              aria-describedby={describedBy}
              value={values.groupSize}
              onChange={(event) => update({ groupSize: event.target.value })}
              className="text-base"
            />
          )}
        </Field>
      </div>

      <Field
        label="Notes"
        optional
        hint="What you want to see, which suppliers or cities, anything we should plan around."
        error={errors.notes}
      >
        {({ id, invalid, describedBy }) => (
          <TextArea
            id={id}
            rows={5}
            invalid={invalid}
            aria-describedby={describedBy}
            value={values.notes}
            onChange={(event) => update({ notes: event.target.value })}
          />
        )}
      </Field>

      {/* Honeypot: invisible and unreachable for people, tempting for bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(event) => update({ website: event.target.value })}
          />
        </label>
      </div>

      <p className="rounded-sm border border-hairline bg-surface px-4 py-3.5 text-sm leading-relaxed text-ink-muted">
        We use these details to reply to this enquiry and nothing else. No account is created and
        nothing is charged.
      </p>

      {submitError && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-sm border border-flag/30 bg-flag-wash px-4 py-3 text-sm text-flag"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {submitError}
        </p>
      )}

      <Button type="submit" size="lg" disabled={submitting} aria-busy={submitting || undefined}>
        {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {submitting ? "Sending your enquiry" : "Send enquiry"}
      </Button>
    </form>
  );
}
