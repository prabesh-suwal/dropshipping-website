"use client";

import { useId } from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";

const CONTROL =
  "w-full rounded-[7px] border bg-surface px-3.5 text-ink outline-none transition-colors " +
  "placeholder:text-ink-faint/70 focus:border-cargo";

const OK = "border-hairline-strong";
const BAD = "border-flag bg-flag-wash/40";

interface FieldShellProps {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: (props: { id: string; invalid: boolean; describedBy?: string }) => React.ReactNode;
}

export function Field({ label, hint, error, optional, className, children }: FieldShellProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.8125rem] font-medium text-ink">
          {label}
        </label>
        {optional && <span className="text-[0.75rem] text-ink-faint">Optional</span>}
      </div>

      <div className="mt-1.5">{children({ id, invalid: Boolean(error), describedBy })}</div>

      {error ? (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-[0.8125rem] text-flag">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1.5 text-[0.8125rem] text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  invalid,
  mono,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; mono?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(CONTROL, "h-11", invalid ? BAD : OK, mono && "font-mono text-sm", className)}
      {...props}
    />
  );
}

export function TextArea({
  invalid,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(CONTROL, "min-h-24 resize-y py-2.5 text-[0.9375rem] leading-relaxed", invalid ? BAD : OK, className)}
      {...props}
    />
  );
}

export function Select({
  invalid,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(CONTROL, "h-11 appearance-none pr-9 text-[0.9375rem]", invalid ? BAD : OK, className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%235a6b85' stroke-width='1.6'%3E%3Cpath d='M4 6.5 8 10.5l4-4'/%3E%3C/svg%3E\")",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 0.75rem center",
        backgroundSize: "1rem",
      }}
      {...props}
    />
  );
}
