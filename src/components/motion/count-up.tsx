"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { useReducedMotion } from "./use-reduced-motion";

interface CountUpProps {
  to: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Counts from zero to `to` when the number scrolls into view.
 *
 * The animated digits are aria-hidden and the real figure sits in a
 * visually-hidden span beside them. That does three things at once: a screen
 * reader hears "25 countries" rather than a stream of intermediate numbers,
 * the server and the first client render agree (no hydration mismatch), and
 * the true value is in the DOM even if JavaScript never runs.
 */
export function CountUp({
  to,
  suffix = "",
  prefix = "",
  durationMs = 1600,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduced = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      // Ease-out cubic: quick off the mark, settling at the end, which reads
      // as a counter arriving rather than a linear ticker.
      setValue(Math.round(to * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduced, to, durationMs]);

  const display = reduced ? to : value;

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">
        {prefix}
        {display.toLocaleString("en-US")}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {to.toLocaleString("en-US")}
        {suffix}
      </span>
    </span>
  );
}
