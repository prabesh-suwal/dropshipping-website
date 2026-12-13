"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { canSmoothScroll } from "@/lib/motion";

/**
 * Lenis smooth scrolling, mounted once at the root.
 *
 * Skipped when the visitor prefers reduced motion — hijacking the scroll
 * wheel is exactly the kind of movement that preference is asking us not to
 * do — and on touch devices, which already have good native momentum. In both
 * cases native scrolling is the correct fallback. The rule lives in
 * `canSmoothScroll` so it is tested and stated once.
 */
export function SmoothScroll() {
  useEffect(() => {
    const allowed = canSmoothScroll({
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      finePointer: window.matchMedia("(pointer: fine)").matches,
    });
    if (!allowed) return;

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
