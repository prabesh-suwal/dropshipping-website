"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The lookup used to be a plain GET form, which gives no feedback while the
 * server finds the request and redirects. Routing in a transition keeps the
 * page where it is and lets the button say it is working.
 */
export function TrackForm({ initialRef, submitted }: { initialRef: string; submitted: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <form
      action="/track"
      method="get"
      className="mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("ref");
        if (typeof value !== "string" || !value.trim()) return;
        startTransition(() => router.push(`/track?ref=${encodeURIComponent(value.trim())}`));
      }}
    >
      <label htmlFor="ref" className="eyebrow">
        Reference
      </label>
      <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
        <div className="flex flex-1 items-center gap-3 rounded-md border border-hairline-strong bg-surface px-4 shadow-card focus-within:border-cargo">
          <Search className="size-[18px] shrink-0 text-ink-faint" aria-hidden />
          <input
            id="ref"
            name="ref"
            required
            autoComplete="off"
            spellCheck={false}
            defaultValue={initialRef}
            placeholder="HC-2026-K4R9TQ"
            aria-invalid={submitted || undefined}
            aria-describedby={submitted ? "ref-error" : undefined}
            className="h-12 w-full min-w-0 bg-transparent font-mono text-sm uppercase tracking-[0.06em] text-ink outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-faint/70"
          />
        </div>
        <Button type="submit" size="lg" disabled={pending} aria-busy={pending || undefined}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {pending ? "Looking" : "Find it"}
        </Button>
      </div>

      {submitted && !pending && (
        <p
          id="ref-error"
          className="mt-3 flex items-start gap-2 rounded-sm border border-flag/30 bg-flag-wash px-4 py-3 text-sm text-flag"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          No request matches that reference. Check it against your confirmation email — letters and
          digits only, no spaces.
        </p>
      )}
    </form>
  );
}
