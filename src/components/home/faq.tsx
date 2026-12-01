"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";

const FAQS = [
  {
    q: "Do I need to know the supplier already?",
    a: "No. That is the job. Send a link, a photo from a trade show, or a description of what you want, and we identify who manufactures it. Most buyers come to us with a screenshot and nothing else.",
  },
  {
    q: "What does a quote actually include?",
    a: "Goods, domestic freight inside China, inspection, packaging, international freight, duties where we can estimate them, and our service fee — each on its own line. The quote states its currency, what it assumes, what it excludes and how long it holds. If a line looks wrong you can argue with that line.",
  },
  {
    q: "Is there a minimum order?",
    a: "We do not set one, but suppliers do, and it varies enormously by product. Part of what comes back in your quote is the real MOQ for the item you asked about, and where we could find a supplier willing to go lower.",
  },
  {
    q: "What happens if the goods are wrong?",
    a: "Every order is counted, checked against your specification and photographed at our Guangzhou warehouse before it ships, and you see those photographs. A problem caught there costs a conversation with the supplier. The same problem caught at your door costs a return shipment across the world.",
  },
  {
    q: "How do you charge?",
    a: "A service fee shown as its own line on the quote, separate from the supplier price. You can see what the goods cost and what we cost, which is the whole point of quoting line by line.",
  },
  {
    q: "Which countries do you ship to?",
    a: "Over forty, across the Americas, Europe, the Middle East, Africa, Asia and the Pacific. Freight cost and duties depend on the destination, so we price each shipment rather than publishing a rate card that would be out of date by the time you read it.",
  },
];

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
          <span className="mt-1 font-mono text-[0.6875rem] tracking-[0.16em] text-ink-faint">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="flex-1 font-display text-[1.125rem] font-bold tracking-[-0.01em] text-ink sm:text-[1.25rem]">
            {q}
          </span>
          <span
            aria-hidden
            className={cn(
              "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition-all duration-300",
              open
                ? "rotate-45 border-cargo bg-cargo text-white"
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
            <p className="max-w-3xl pb-7 pl-[2.75rem] pr-12 text-[0.9375rem] leading-relaxed text-ink-muted">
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
      className="mx-auto max-w-[1180px] px-5 py-24 sm:px-8"
      aria-labelledby="faq-heading"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,30%)_minmax(0,1fr)] lg:gap-20">
        <div>
          <p className="eyebrow">Straight answers</p>
          <h2 id="faq-heading" className="display mt-4 text-[2rem] sm:text-[2.5rem]">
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
