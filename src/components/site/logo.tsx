import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * A palletised stack seen edge-on: bars widening downward, with the leading
 * (top) bar pushed right and picked out in cargo orange — load on the move.
 *
 * Two colours only. An earlier three-tone version read as a tricolour flag
 * rather than a stack, which is exactly the kind of accidental meaning a mark
 * cannot afford.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)}>
      <rect x="9" y="4" width="12" height="4.25" rx="1.25" fill="var(--color-cargo)" />
      <rect x="5" y="9.875" width="16" height="4.25" rx="1.25" fill="var(--color-ink)" />
      <rect x="3" y="15.75" width="18" height="4.25" rx="1.25" fill="var(--color-ink)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5 group", className)}
      aria-label="HAMROCARGO home"
    >
      <LogoMark className="size-[22px] transition-transform duration-200 group-hover:translate-x-0.5" />
      <span className="font-display text-[0.9375rem] font-extrabold tracking-[-0.01em] text-ink sm:text-[1.0625rem]">
        HAMRO<span className="font-semibold text-ink-muted">CARGO</span>
      </span>
    </Link>
  );
}
