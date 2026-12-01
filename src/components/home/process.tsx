"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ClipboardCheck, Factory, Plane, Receipt, Send } from "lucide-react";
import { cn } from "@/lib/cn";
import { MEDIA, type Media } from "@/lib/media";

/**
 * The fulfilment route as a scroll-driven timeline: steps on the left, a
 * sticky photograph on the right that changes to match whichever step you are
 * reading. The rail between the markers fills as you descend.
 *
 * Numbered because this genuinely is a sequence — step four cannot happen
 * before step two. The numbers carry order, they are not decoration.
 */

interface Step {
  icon: typeof Send;
  title: string;
  body: string;
  image: Media;
}

const STEPS: Step[] = [
  {
    icon: Send,
    title: "Send it",
    body: "A link from 1688, Taobao or Alibaba. A photo from a trade show. A video of the thing on someone else's shelf. Whatever you have is enough to start — you do not need to know who makes it.",
    image: MEDIA.portDay,
  },
  {
    icon: Factory,
    title: "We find who makes it",
    body: "Our team in Guangzhou identifies the manufacturer rather than the reseller wherever we can, checks they are a real operating business, and negotiates at the volume you asked for.",
    image: MEDIA.factoryAssembly,
  },
  {
    icon: Receipt,
    title: "We quote it line by line",
    body: "Goods, domestic freight, inspection, packaging, international freight and our fee — each on its own line, with the currency, the assumptions and how long the price holds. Nothing is bought until you approve it.",
    image: MEDIA.textileFactory,
  },
  {
    icon: ClipboardCheck,
    title: "Inspect and consolidate",
    body: "Goods arrive at our warehouse, get counted, checked against your specification and photographed. You see the photographs. A problem found in Guangzhou costs a conversation; the same problem found at your door costs a return shipment.",
    image: MEDIA.inspectionEngineers,
  },
  {
    icon: Plane,
    title: "Ship and deliver",
    body: "Orders from several suppliers combine into one shipment, which is where most of the freight saving comes from. We prepare customs paperwork and hand over to the carrier with tracking that runs to your door.",
    image: MEDIA.airFreight,
  },
];

export function Process() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const reduced = useReducedMotion();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        // The step nearest the middle of the viewport wins, so the image
        // matches whatever the reader's eye is actually on.
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visible) return;
        const index = stepRefs.current.indexOf(visible.target as HTMLLIElement);
        if (index >= 0) setActive(index);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.5, 1] },
    );

    for (const node of stepRefs.current) if (node) observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const current = STEPS[active];

  return (
    <section
      id="process"
      className="mx-auto max-w-[1180px] px-5 py-24 sm:px-8 lg:py-32"
      aria-labelledby="process-heading"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">The route</p>
        <h2 id="process-heading" className="display mt-4 text-[2rem] sm:text-[2.75rem]">
          Five steps between a link
          <br className="hidden sm:block" /> and a loading dock.
        </h2>
      </div>

      <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,46%)] lg:gap-20">
        {/* ---- Steps -------------------------------------------- */}
        <ol className="relative">
          {/* The rail, and the portion of it already travelled. */}
          <span
            aria-hidden
            className="absolute left-[23px] top-4 bottom-4 w-px bg-hairline"
          />
          <motion.span
            aria-hidden
            className="absolute left-[23px] top-4 w-px origin-top bg-cargo"
            initial={false}
            animate={{ height: `${(active / Math.max(STEPS.length - 1, 1)) * 100}%` }}
            transition={{ duration: reduced ? 0 : 0.45, ease: "easeOut" }}
            style={{ bottom: "auto", maxHeight: "calc(100% - 2rem)" }}
          />

          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === active;
            const isPast = index < active;

            return (
              <li
                key={step.title}
                ref={(node) => {
                  stepRefs.current[index] = node;
                }}
                className="relative flex gap-6 pb-12 last:pb-0"
              >
                <div
                  className={cn(
                    "relative z-10 grid size-12 shrink-0 place-items-center rounded-full border-2 bg-paper transition-colors duration-300",
                    isActive
                      ? "border-cargo bg-cargo text-white"
                      : isPast
                        ? "border-cargo/40 text-cargo"
                        : "border-hairline-strong text-ink-faint",
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                </div>

                <div className="min-w-0 pt-1.5">
                  <span
                    className={cn(
                      "font-mono text-[0.6875rem] tracking-[0.18em] transition-colors",
                      isActive ? "text-cargo" : "text-ink-faint",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <h3
                    className={cn(
                      "mt-2 font-display text-[1.375rem] font-bold tracking-[-0.015em] transition-colors",
                      isActive ? "text-ink" : "text-ink-soft",
                    )}
                  >
                    {step.title}
                  </h3>

                  <p className="mt-2.5 max-w-lg text-[0.9375rem] leading-relaxed text-ink-muted">
                    {step.body}
                  </p>

                  {/* The matching photograph, inline on narrow screens where
                      there is no room for a sticky column beside the text. */}
                  <div className="relative mt-5 aspect-[16/10] overflow-hidden rounded-[10px] border border-hairline lg:hidden">
                    <Image
                      src={step.image.src}
                      alt={step.image.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 0px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {/* ---- Sticky image ------------------------------------- */}
        <div className="hidden lg:block">
          <div className="sticky top-28 overflow-hidden rounded-[14px] border border-hairline bg-surface-sunk shadow-lift">
            <div className="relative aspect-[4/5]">
              <AnimatePresence mode="sync">
                <motion.div
                  key={current.image.src}
                  className="absolute inset-0"
                  initial={reduced ? false : { opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.6, ease: "easeOut" }}
                >
                  <Image
                    src={current.image.src}
                    alt={current.image.alt}
                    fill
                    sizes="(min-width: 1024px) 46vw, 0px"
                    className="object-cover"
                  />
                </motion.div>
              </AnimatePresence>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-abyss/85 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-5">
                <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-teal">
                  Step {String(active + 1).padStart(2, "0")}
                </span>
                <p className="mt-1 font-display text-[1.25rem] font-bold text-white">
                  {current.title}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
