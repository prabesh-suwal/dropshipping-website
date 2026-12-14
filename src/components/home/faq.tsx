"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { FAQS } from "@/content/faq";

function Item({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const panelId = useId();
  const buttonId = `${panelId}-button`;

  return (
    <div className="border-b border-hairline">
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="group flex w-full items-start gap-5 py-6 text-left"
        >
          <span className="mt-1 font-mono text-xs tracking-[0.16em] text-ink-faint">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="flex-1 font-display text-lg font-bold tracking-[-0.01em] text-ink sm:text-xl">
            {q}
          </span>
          <span
            aria-hidden
            className={cn(
              "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition-all duration-300",
              open
                ? "rotate-45 border-ink bg-ink text-paper"
                : "border-hairline-strong text-ink-muted group-hover:border-ink-faint",
            )}
          >
            <Plus className="size-4" />
          </span>
        </button>
      </h3>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.34, ease: [0.2, 0.7, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p className="max-w-3xl pb-7 pl-[2.75rem] pr-12 text-base leading-relaxed text-ink-muted">
              {a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Faq() {
  return (
    <section
      id="faq"
      className="mx-auto max-w-[1320px] px-4 py-24 sm:px-6"
      aria-labelledby="faq-heading"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,30%)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 id="faq-heading" className="display text-3xl sm:text-4xl">
            Before you ask.
          </h2>
        </div>

        <div className="border-t border-hairline">
          {FAQS.map((faq, index) => (
            <Item key={faq.q} q={faq.q} a={faq.a} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
