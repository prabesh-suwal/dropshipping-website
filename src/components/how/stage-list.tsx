"use client";

import { useRef } from "react";
import { motion, useScroll } from "motion/react";
import { Reveal } from "@/components/motion/reveal";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";

export interface Stage {
  label: string;
  body: string;
}

/**
 * The five stages with a thin rail that fills as you read down them: the same
 * story as the home journey, without pinning anything.
 */
export function StageList({ stages }: { stages: readonly Stage[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });

  return (
    <ol ref={ref} className="relative mt-16 border-t border-hairline pl-6 md:pl-8">
      <span aria-hidden className="absolute bottom-0 left-0 top-0 w-px bg-hairline-strong" />
      <motion.span
        aria-hidden
        className="absolute bottom-0 left-0 top-0 w-0.5 origin-top bg-teal"
        style={{ scaleY: reduced ? 1 : scrollYProgress }}
      />
      {stages.map((stage, index) => (
        <Reveal
          as="li"
          key={stage.label}
          className="grid gap-x-10 gap-y-3 border-b border-hairline py-9 md:grid-cols-[4rem_minmax(0,22rem)_minmax(0,1fr)]"
        >
          <span className="font-mono text-xs tracking-[0.16em] text-ink">
            {String(index + 1).padStart(2, "0")}
          </span>
          <h2 className="font-display text-xl font-bold tracking-[-0.015em] text-ink">
            {stage.label}
          </h2>
          <p className="text-base leading-relaxed text-ink-muted">{stage.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}
