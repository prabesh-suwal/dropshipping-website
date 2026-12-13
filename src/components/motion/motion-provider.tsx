"use client";

import { MotionConfig } from "motion/react";

/**
 * Mounted once at the root. `reducedMotion="user"` makes every `motion`
 * component skip transform and layout animation when the visitor has asked
 * for less motion, so new components do not each have to remember to check.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
