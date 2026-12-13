"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { STATUS_FILTERS, inboxHref, type InboxQuery, type StatusFilter } from "@/lib/inbox";

/**
 * Status chips are plain links (they work without JavaScript and every view is
 * a shareable URL). The search box waits for a pause in typing, then replaces
 * the URL so the server re-filters.
 */
export function InboxControls({
  query,
  counts,
}: {
  query: InboxQuery;
  counts: Record<StatusFilter, number>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(query.q);
  // What this box last put in the URL, so an echo of our own search is not
  // mistaken for an outside change and does not overwrite what is being typed.
  const [pushed, setPushed] = useState(query.q);
  const [seen, setSeen] = useState(query.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The URL changed from outside (back button, "Clear filters"): follow it.
  if (query.q !== seen) {
    setSeen(query.q);
    if (query.q !== pushed) {
      setValue(query.q);
      setPushed(query.q);
    }
  }

  function push(q: string) {
    const trimmed = q.trim();
    setPushed(trimmed);
    startTransition(() => router.replace(inboxHref({ status: query.status, q: trimmed })));
  }

  function onChange(next: string) {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => push(next), 250);
  }

  return (
    <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((filter) => {
          const active = filter.id === query.status;
          return (
            <Link
              key={filter.id}
              href={inboxHref({ status: filter.id, q: query.q })}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm transition-colors",
                active
                  ? "border-ink bg-ink text-paper"
                  : "border-hairline-strong text-ink-muted hover:border-ink-faint hover:text-ink",
              )}
            >
              {filter.label}
              <span
                className={cn(
                  "font-mono text-xs tabular-nums",
                  active ? "text-paper/70" : "text-ink-faint",
                )}
              >
                {counts[filter.id]}
              </span>
            </Link>
          );
        })}
      </nav>

      <div
        className={cn(
          "flex h-11 w-full items-center gap-2 rounded-md border border-hairline-strong bg-surface px-3 transition-colors focus-within:border-cargo lg:max-w-xs",
          pending && "opacity-70",
        )}
      >
        <Search className="size-4 shrink-0 text-ink-faint" aria-hidden />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Reference, name, company, email"
          aria-label="Search requests"
          autoComplete="off"
          spellCheck={false}
          className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setValue("");
              push("");
            }}
            className="grid size-8 shrink-0 place-items-center rounded-sm text-ink-faint hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
