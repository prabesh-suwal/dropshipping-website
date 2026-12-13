"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Search, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { normalizeReference, referenceStatus } from "@/lib/reference";

/**
 * The lookup used to be a plain GET form, which gives no feedback while the
 * server finds the request and redirects. It now tells the buyer as they type
 * whether the reference is well formed, and routes in a transition so the
 * button can say it is working.
 */
export function TrackForm({ initialRef, submitted }: { initialRef: string; submitted: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(initialRef);

  const status = referenceStatus(value);
  // The "not found" message belongs to the reference that was searched for;
  // once the buyer edits it, it no longer applies.
  const showServerError = submitted && !pending && value.trim() === initialRef.trim();

  return (
    <form
      action="/track"
      method="get"
      className="mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        if (status !== "valid") return;
        startTransition(() =>
          router.push(`/track?ref=${encodeURIComponent(normalizeReference(value))}`),
        );
      }}
    >
      <label htmlFor="ref" className="eyebrow">
        Reference
      </label>
      <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
        <div
          className={cn(
            "flex flex-1 items-center gap-3 rounded-md border bg-surface px-4 shadow-card transition-colors focus-within:border-cargo",
            status === "valid" ? "border-cleared/50" : "border-hairline-strong",
          )}
        >
          <Search className="size-[18px] shrink-0 text-ink-faint" aria-hidden />
          <input
            id="ref"
            name="ref"
            required
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="HC-2026-K4R9TQ"
            aria-invalid={status === "invalid" || showServerError || undefined}
            aria-describedby="ref-feedback"
            className="h-12 w-full min-w-0 bg-transparent font-mono text-sm uppercase tracking-[0.06em] text-ink outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-faint/70"
          />
          {status === "valid" && (
            <Check className="pop-in size-[18px] shrink-0 text-cleared" aria-hidden />
          )}
        </div>
        <Button
          type="submit"
          size="lg"
          disabled={pending || status !== "valid"}
          aria-busy={pending || undefined}
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {pending ? "Looking" : "Find it"}
        </Button>
      </div>

      <div id="ref-feedback" aria-live="polite" className="min-h-6">
        {status === "valid" && !pending && !showServerError && (
          <p className="mt-3 flex items-center gap-2 text-sm text-cleared">
            <Check className="size-4 shrink-0" aria-hidden />
            Looks right
          </p>
        )}
        {status === "invalid" && (
          <p className="mt-3 text-sm text-ink-muted">
            A reference is HC, the year, then six letters or digits, like HC-2026-K4R9TQ.
          </p>
        )}
        {showServerError && (
          <p
            id="ref-error"
            className="mt-3 flex items-start gap-2 rounded-sm border border-flag/30 bg-flag-wash px-4 py-3 text-sm text-flag"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            No request matches that reference. Check it against your confirmation email.
          </p>
        )}
      </div>
    </form>
  );
}
