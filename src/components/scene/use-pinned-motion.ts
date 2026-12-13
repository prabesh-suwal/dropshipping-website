"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** True when a pinned, scroll-driven scene is appropriate. False on the server. */
export function usePinnedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => !window.matchMedia(QUERY).matches, () => false);
}
