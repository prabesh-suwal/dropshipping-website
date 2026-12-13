"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * The wizard's entire state comes from localStorage, so server-rendering it
 * would only produce an empty form to be thrown away a moment later. Loading
 * it client-side lets the draft be read synchronously in useState, which
 * removes the hydrate-through-an-effect dance and the flash of an empty form
 * that came with it.
 */
const QuoteWizard = dynamic(() => import("./wizard").then((m) => m.QuoteWizard), {
  ssr: false,
  loading: () => (
    <div
      className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14"
      aria-busy="true"
      aria-label="Loading your request"
    >
      <div>
        <div className="border-b border-hairline pb-6">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-1 w-full rounded-full" />
          <div className="mt-5 flex gap-6">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
        <Skeleton className="mt-8 h-10 w-56" />
        <Skeleton className="mt-8 h-72 w-full" />
        <Skeleton className="mt-5 h-12 w-full" />
      </div>
      <Skeleton className="hidden h-80 w-full lg:block" />
    </div>
  ),
});

export function WizardLoader() {
  return <QuoteWizard />;
}
