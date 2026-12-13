/**
 * Animated shipping routes drawn over the hero photograph.
 *
 * Pure SVG with CSS keyframes — no canvas, no WebGL, no JavaScript on the main
 * thread. Only `stroke-dashoffset` and `transform` animate, both of which the
 * compositor handles, so this costs essentially nothing while scrolling.
 *
 * Decorative: aria-hidden, and the whole thing stops under
 * prefers-reduced-motion via the global rule in globals.css.
 */

import { ShipmentDot } from "./shipment-dot";

interface Lane {
  d: string;
  /** Seconds for one travelling dot to cross the arc. */
  duration: number;
  delay: number;
}

const LANES: Lane[] = [
  { d: "M -40 300 C 220 140, 520 120, 800 230", duration: 9, delay: 0 },
  { d: "M -40 360 C 260 300, 600 330, 980 250", duration: 12, delay: 1.6 },
  { d: "M -40 240 C 180 90, 460 40, 760 90", duration: 11, delay: 3.2 },
  { d: "M -40 420 C 300 430, 640 470, 1000 400", duration: 14, delay: 0.8 },
];

export function RouteField({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1000 560"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <defs>
        <linearGradient id="lane-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="var(--color-onabyss)" stopOpacity="0" />
          <stop offset="45%" stopColor="var(--color-onabyss)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--color-onabyss)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {LANES.map((lane, index) => (
        <g key={index}>
          {/* The lane itself: a faint dashed line that drifts forward. */}
          <path
            d={lane.d}
            fill="none"
            stroke="url(#lane-fade)"
            strokeWidth="1.25"
            strokeDasharray="5 9"
            style={{
              animation: `route-dash ${lane.duration * 3}s linear infinite`,
              animationDelay: `${lane.delay}s`,
            }}
          />

          {/* A shipment running the lane. Guarded for reduced motion — the
              hero is decorative, so there it simply disappears. */}
          <ShipmentDot
            path={lane.d}
            durationSeconds={lane.duration}
            beginSeconds={lane.delay}
            radius={3}
          />
        </g>
      ))}
    </svg>
  );
}
