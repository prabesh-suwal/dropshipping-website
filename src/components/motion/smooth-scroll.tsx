"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Lenis smooth scrolling, mounted once at the root.
 *
 * Skipped entirely when the visitor prefers reduced motion — hijacking the
 * scroll wheel is exactly the kind of movement that preference is asking us
 * not to do, and native scrolling is the correct fallback rather than a
 * slower version of the same effect.
 */
export function SmoothScroll() {
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (prefersReduced.matches) return;

    const lenis = new Lenis({
      duration: 0.8,
      easing: (t: number) => 1 - Math.pow(1 - t, 5),
      // Touch devices already have good native momentum; overriding it makes
      // phones feel laggy, so Lenis drives the wheel only.
      syncTouch: false,
    });

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return null;
}
