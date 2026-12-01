"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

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
    <div className="flex min-h-[60vh] items-center justify-center" aria-busy="true">
      <Loader2 className="size-5 animate-spin text-ink-faint" aria-hidden />
      <span className="sr-only">Loading your request</span>
    </div>
  ),
});

export function WizardLoader() {
  return <QuoteWizard />;
}
