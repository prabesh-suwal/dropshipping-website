import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * A palletised stack seen edge-on: bars widening downward, with the leading
 * (top) bar pushed right and picked out in brand teal — load on the move. (Orange is reserved for
 * the main action, never for the brand.)
 *
 * Two colours only. An earlier three-tone version read as a tricolour flag
 * rather than a stack, which is exactly the kind of accidental meaning a mark
 * cannot afford.
 */
export function LogoMark({ className, onDark }: { className?: string; onDark?: boolean }) {
  const body = onDark ? "var(--color-onabyss)" : "var(--color-ink)";
  const top = onDark ? "var(--color-teal-bright)" : "var(--color-teal)";

  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)}>
      <rect x="9" y="4" width="12" height="4.25" rx="1.25" fill={top} />
      <rect x="5" y="9.875" width="16" height="4.25" rx="1.25" fill={body} />
      <rect x="3" y="15.75" width="18" height="4.25" rx="1.25" fill={body} />
    </svg>
  );
}

export function Logo({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex min-h-11 items-center gap-2.5", className)}
      aria-label="Droppershub home"
    >
      <LogoMark
        onDark={onDark}
        className="size-[22px] transition-transform duration-200 group-hover:translate-x-0.5"
      />
      <span
        className={cn(
          "font-display text-base font-extrabold tracking-[-0.01em] transition-colors sm:text-base",
          onDark ? "text-onabyss" : "text-ink",
        )}
      >
        Droppers
        <span className={cn("font-semibold", onDark ? "text-teal-bright" : "text-teal")}>
          hub
        </span>
      </span>
    </Link>
  );
}
