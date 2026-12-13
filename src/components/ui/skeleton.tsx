import { cn } from "@/lib/cn";

/**
 * A placeholder block shaped like the content that is about to arrive. It
 * pulses (the global reduced-motion rule flattens that for people who ask),
 * and is hidden from assistive tech — the route's `aria-busy` wrapper says
 * "loading" once, instead of every block saying nothing.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("animate-pulse rounded-md bg-surface-sunk", className)} />
  );
}
