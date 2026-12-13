"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Hydration-safe replacement for motion's `useReducedMotion`.
 *
 * Motion's hook already reports the real preference on the client's first
 * render, while the server always rendered the full-motion markup. For
 * visitors who ask for reduced motion that mismatch made React discard the
 * server HTML and re-render the whole page. This one answers `false` while
 * hydrating (matching the server) and the real preference right after.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}
