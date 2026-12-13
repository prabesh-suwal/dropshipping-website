"use client";

import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotion } from "./use-reduced-motion";
import { cn } from "@/lib/cn";
import { DURATION, EASE_OUT, STAGGER } from "@/lib/motion";

type Direction = "up" | "left" | "right" | "none";

const MOTION_TAGS = {
  div: motion.div,
  section: motion.section,
  li: motion.li,
  article: motion.article,
  span: motion.span,
} as const;

const OFFSET: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: 28 },
  left: { x: -32, y: 0 },
  right: { x: 32, y: 0 },
  none: { x: 0, y: 0 },
};

interface RevealProps {
  children: React.ReactNode;
  direction?: Direction;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "span";
  /** Also resolve from a soft blur, for hero-scale arrivals. */
  blur?: boolean;
}

/**
 * Scroll-triggered entrance. Animates transform and opacity only — both are
 * GPU-composited, so a page full of these does not cost layout work.
 *
 * With prefers-reduced-motion the content renders in place, already visible.
 * It is never hidden behind an animation that will not run.
 */
export function Reveal({
  children,
  direction = "up",
  delay = 0,
  className,
  as = "div",
  blur = false,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const reduced = useReducedMotion();

  // Indexing `motion` by a tag union gives a ref type that is the
  // intersection of every element in the union, which nothing satisfies.
  // The runtime element is correct; only the static type needs pinning.
  const Component = MOTION_TAGS[as] as typeof motion.div;
  const from = OFFSET[direction];

  // Same element type either way, so switching after hydration never remounts
  // the subtree. Reduced motion simply lands on the final state at once.
  if (reduced) {
    return (
      <Component
        ref={ref}
        className={className}
        initial={false}
        animate={{ opacity: 1, x: 0, y: 0, ...(blur && { filter: "blur(0px)" }) }}
        transition={{ duration: 0 }}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component
      ref={ref}
      className={cn(className)}
      // A filter, even blur(0px), creates a stacking context and a containing
      // block for fixed/sticky children, so it is only set when asked for.
      initial={{ opacity: 0, x: from.x, y: from.y, ...(blur && { filter: "blur(6px)" }) }}
      animate={inView ? { opacity: 1, x: 0, y: 0, ...(blur && { filter: "blur(0px)" }) } : undefined}
      transition={{ duration: DURATION.slow, delay, ease: EASE_OUT }}
    >
      {children}
    </Component>
  );
}

/**
 * Staggered children. The parent decides the rhythm so a grid of cards does
 * not need a hand-tuned delay on every item.
 */
export function RevealGroup({
  children,
  className,
  stagger = STAGGER,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduced = useReducedMotion();

  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={reduced || inView ? "shown" : "hidden"}
      variants={{ shown: { transition: { staggerChildren: reduced ? 0 : stagger } } }}
    >
      {children}
    </motion.div>
  );
}

export const revealItem = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};

/** A child of RevealGroup that takes its turn in the stagger. */
export function RevealItem({
  children,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "li" | "article" | "span";
}) {
  const Component = MOTION_TAGS[as] as typeof motion.div;
  return (
    <Component className={className} variants={revealItem}>
      {children}
    </Component>
  );
}
