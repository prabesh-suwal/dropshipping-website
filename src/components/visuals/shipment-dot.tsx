"use client";

import { useReducedMotion } from "@/components/motion/use-reduced-motion";

/**
 * A dot travelling along a lane path.
 *
 * This exists as its own client component for one reason: SMIL
 * (`<animateMotion>`) is not covered by the global
 * `prefers-reduced-motion` CSS rule, which only reaches `animation-*` and
 * `transition-*`. Without an explicit check these dots would keep gliding
 * around the page for exactly the people who asked them not to.
 *
 * Under reduced motion it renders a static marker at the destination instead
 * of nothing, so the diagram still reads as a network with traffic on it.
 */
export function ShipmentDot({
  path,
  durationSeconds,
  beginSeconds = 0,
  radius = 3.5,
  restAt,
}: {
  path: string;
  durationSeconds: number;
  beginSeconds?: number;
  radius?: number;
  restAt?: { x: number; y: number };
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    if (!restAt) return null;
    return <circle cx={restAt.x} cy={restAt.y} r={radius} fill="var(--color-onabyss)" opacity="0.8" />;
  }

  return (
    <circle r={radius} fill="var(--color-onabyss)">
      <animateMotion
        dur={`${durationSeconds}s`}
        begin={`${beginSeconds}s`}
        repeatCount="indefinite"
        path={path}
      />
      <animate
        attributeName="opacity"
        values="0;1;1;0"
        keyTimes="0;0.1;0.88;1"
        dur={`${durationSeconds}s`}
        begin={`${beginSeconds}s`}
        repeatCount="indefinite"
      />
    </circle>
  );
}
