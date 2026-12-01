"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  BadgeCheck,
  Boxes,
  Handshake,
  PlaneTakeoff,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { MEDIA, type Media } from "@/lib/media";

/**
 * Capabilities as a pinned horizontal track: the section holds still while the
 * cards travel sideways under the scroll.
 *
 * Only the desktop track is pinned. Narrow screens get a snap-scrolling swipe
 * carousel instead — hijacking vertical scroll on a phone fights the one
 * gesture people rely on. The two are swapped with `hidden`/`lg:block` so the
 * unused one contributes no height.
 */

interface Capability {
  icon: LucideIcon;
  title: string;
  body: string;
  image: Media;
}

const CAPABILITIES: Capability[] = [
  {
    icon: Search,
    title: "Product sourcing",
    body: "You send a link, a photo or a description. We find who actually manufactures it, not the fifth reseller listing it.",
    image: MEDIA.factoryAssembly,
  },
  {
    icon: ShieldCheck,
    title: "Supplier verification",
    body: "Business licence, operating history and production capacity checked before a single yuan moves. Factories, not trading-company façades.",
    image: MEDIA.textileFactory,
  },
  {
    icon: Handshake,
    title: "Price negotiation",
    body: "We negotiate in Mandarin at your volume, and show you the supplier price separately from our fee so you can see the whole deal.",
    image: MEDIA.portDay,
  },
  {
    icon: BadgeCheck,
    title: "Quality inspection",
    body: "Every order counted, checked against your specification and photographed at our bench before it is allowed to ship.",
    image: MEDIA.inspectionEngineers,
  },
  {
    icon: Boxes,
    title: "Consolidation",
    body: "Goods from several suppliers combine into one shipment at our Guangzhou warehouse. This is where most of the freight saving comes from.",
    image: MEDIA.warehouseAisle,
  },
  {
    icon: PlaneTakeoff,
    title: "Freight and customs",
    body: "Express, air or sea with customs paperwork prepared, duties estimated up front and tracking that runs through to your door.",
    image: MEDIA.airFreight,
  },
];

function Card({ capability, index }: { capability: Capability; index: number }) {
  const Icon = capability.icon;

  return (
    <article className="group relative flex h-full w-[82vw] shrink-0 flex-col overflow-hidden rounded-[14px] border border-hairline bg-surface shadow-card sm:w-[62vw] lg:w-[26rem]">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={capability.image.src}
          alt={capability.image.alt}
          fill
          sizes="(min-width: 1024px) 26rem, (min-width: 640px) 62vw, 82vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-abyss/55 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-abyss/70 px-2.5 py-1 font-mono text-[0.625rem] tracking-[0.16em] text-teal backdrop-blur-sm">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <span className="grid size-11 place-items-center rounded-[10px] bg-cargo-wash text-cargo-deep">
          <Icon className="size-5" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-[1.25rem] font-bold tracking-[-0.015em] text-ink">
          {capability.title}
        </h3>
        <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-ink-muted">{capability.body}</p>
      </div>
    </article>
  );
}

function Heading() {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow">What we actually do</p>
      <h2 className="display mt-4 text-[2rem] sm:text-[2.75rem]">
        Five jobs, five companies.
        <br className="hidden sm:block" /> Or one of us.
      </h2>
      <p className="mt-5 text-[1.0625rem] leading-relaxed text-ink-muted">
        Importing from China normally means finding suppliers, judging which are real, negotiating
        in another language, arranging inspection and booking freight. We do all of it and quote it
        as one price you can take apart.
      </p>
    </div>
  );
}

export function Capabilities() {
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: track,
    offset: ["start start", "end end"],
  });

  // Travel far enough to bring the last card fully into frame, no further —
  // overshooting leaves an empty screen at the end of the pin.
  const x = useTransform(scrollYProgress, [0, 1], ["0rem", "-112rem"]);

  return (
    <section
      id="capabilities"
      className="border-t border-hairline bg-paper"
      aria-labelledby="capabilities-heading"
    >
      <h2 id="capabilities-heading" className="sr-only">
        Our capabilities
      </h2>

      {/* ---- Desktop: pinned horizontal track ------------------- */}
      <div ref={track} className="relative hidden h-[420vh] lg:block">
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <div className="mx-auto w-full max-w-[1180px] px-8">
            <Heading />
          </div>

          <motion.div
            style={reduced ? undefined : { x }}
            className="mt-12 flex gap-6 pl-[max(2rem,calc((100vw-1180px)/2+2rem))]"
          >
            {CAPABILITIES.map((capability, index) => (
              <Card key={capability.title} capability={capability} index={index} />
            ))}
          </motion.div>
        </div>
      </div>

      {/* ---- Narrow: swipe carousel ----------------------------- */}
      <div className="lg:hidden">
        <div className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8">
          <Heading />
        </div>
        <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-20 sm:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CAPABILITIES.map((capability, index) => (
            <div key={capability.title} className="snap-start">
              <Card capability={capability} index={index} />
            </div>
          ))}
          <div className="w-1 shrink-0" aria-hidden />
        </div>
      </div>
    </section>
  );
}
