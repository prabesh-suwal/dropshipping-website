"use client";

import { motion, useScroll, useSpring } from "motion/react";

/** Thin fill across the top of the viewport showing how far down the page you are. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const width = useSpring(scrollYProgress, { stiffness: 180, damping: 30, mass: 0.3 });

  return (
    <motion.div
      aria-hidden
      style={{ scaleX: width }}
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-cargo"
    />
  );
}
