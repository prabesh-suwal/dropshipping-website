"use client";

import { useSyncExternalStore } from "react";
import { detectCapability, shouldRender3D } from "@/lib/render-capability";

let cached: boolean | null = null;

function getSnapshot(): boolean {
  // Probing creates a canvas, so do it once per page load.
  if (cached === null) cached = shouldRender3D(detectCapability());
  return cached;
}

const subscribe = () => () => {};

/** False on the server and during hydration, so the static version renders first. */
export function useSceneCapability(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
