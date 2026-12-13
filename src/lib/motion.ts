/** Ease-out with a fast start: arrivals feel quick and settle softly. */
export const EASE_OUT = [0.2, 0.7, 0.3, 1] as const;

/** Seconds. fast/base are for interface feedback and must stay under 400 ms. */
export const DURATION = { fast: 0.18, base: 0.4, slow: 0.7 } as const;

/** Gap between siblings when a group reveals in reading order. */
export const STAGGER = 0.08;

/**
 * Smooth scrolling hijacks the wheel, so it is only for a fine pointer, and
 * never for someone who asked for less motion. Touch keeps native momentum.
 */
export function canSmoothScroll(env: { reducedMotion: boolean; finePointer: boolean }): boolean {
  return env.finePointer && !env.reducedMotion;
}
