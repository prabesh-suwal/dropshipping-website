"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import {
  BadgeCheck,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Compass,
  Handshake,
  PlaneTakeoff,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { MEDIA, type Media } from "@/lib/media";

/**
 * Capabilities as a horizontally scrollable card row. The section no longer
 * pins to vertical scroll — instead the cards scroll natively with touch,
 * trackpad, or a mouse wheel hovering over the row, and arrow buttons on
 * either side page through one card at a time.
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
  {
    icon: Compass,
    title: "China visits",
    body: "Want to meet suppliers in person? We host you in China and manage everything on the ground: factories, interpreters, travel and inspections.",
    image: MEDIA.cranesNight,
  },
];

function Card({ capability, index }: { capability: Capability; index: number }) {
  const Icon = capability.icon;

  return (
    <article
      data-capability-card
      className="group relative flex h-full w-full shrink-0 snap-start flex-col overflow-hidden rounded-lg bg-surface shadow-card lift lg:w-[26rem]"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={capability.image.src}
          alt={capability.image.alt}
          fill
          sizes="(min-width: 1024px) 26rem, 100vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-abyss/55 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-abyss/70 px-2.5 py-1 font-mono text-xs tracking-[0.16em] text-onabyss backdrop-blur-sm">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <span className="grid size-11 place-items-center rounded-md bg-surface-sunk text-ink-soft">
          <Icon className="size-5" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.015em] text-ink">
          {capability.title}
        </h3>
        <p className="mt-2.5 text-base leading-relaxed text-ink-muted">{capability.body}</p>
      </div>
    </article>
  );
}

function Heading() {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow">What we actually do</p>
      <h2 className="display mt-4 text-3xl sm:text-4xl">
        Five jobs, five companies.
        <br className="hidden sm:block" /> Or one of us.
      </h2>
      <p className="mt-5 text-base leading-relaxed text-ink-muted">
        Importing from China normally means finding suppliers, judging which are real, negotiating
        in another language, arranging inspection and booking freight. We do all of it and quote it
        as one price you can take apart.
      </p>
    </div>
  );
}

function ArrowButton({
  direction,
  onClick,
  disabled,
}: {
  direction: "left" | "right";
  onClick: () => void;
  disabled: boolean;
}) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === "left" ? "Previous capability" : "Next capability"}
      className={cn(
        "absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-hairline-strong bg-surface/90 text-ink shadow-lift backdrop-blur-sm transition hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 sm:size-12",
        direction === "left" ? "left-3 lg:left-6" : "right-3 lg:right-6",
      )}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}

export function Capabilities() {
  const scroller = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = useCallback(() => {
    const node = scroller.current;
    if (!node) return;

    const maxScroll = node.scrollWidth - node.clientWidth;
    setCanScrollLeft(node.scrollLeft > 1);
    setCanScrollRight(node.scrollLeft < maxScroll - 1);
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;

    updateArrows();

    const onScroll = () => updateArrows();
    const onResize = () => updateArrows();

    node.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      node.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [updateArrows]);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;

    // A vertical wheel over the row becomes horizontal movement. When the row
    // has no room left in that direction, the event is left alone so the page
    // can keep scrolling instead of trapping the user.
    const onWheel = (event: WheelEvent) => {
      if (node.scrollWidth <= node.clientWidth + 1) return;

      const dominant =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (dominant === 0) return;

      const atLeft = node.scrollLeft <= 0;
      const atRight = node.scrollLeft >= node.scrollWidth - node.clientWidth - 1;

      if ((dominant < 0 && atLeft) || (dominant > 0 && atRight)) return;

      event.preventDefault();
      node.scrollLeft += dominant;
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  const scrollByCard = useCallback(
    (direction: 1 | -1) => {
      const node = scroller.current;
      if (!node) return;

      const card = node.querySelector<HTMLElement>("[data-capability-card]");
      const gap = Number.parseFloat(getComputedStyle(node).columnGap || "0");
      const amount = (card?.offsetWidth ?? Math.round(node.clientWidth * 0.8)) + gap;

      node.scrollBy({ left: direction * amount, behavior: reduced ? "auto" : "smooth" });
    },
    [reduced],
  );

  return (
    <section
      id="capabilities"
      className="border-t border-hairline bg-gradient-to-b from-paper via-surface-sunk/70 to-paper"
      aria-labelledby="capabilities-heading"
    >
      <h2 id="capabilities-heading" className="sr-only">
        Our capabilities
      </h2>

      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="pt-20 lg:pt-28">
          <Heading />
        </div>

        <div className="relative mt-12 lg:mt-16">
        <div
          ref={scroller}
          tabIndex={0}
          aria-label="Capabilities carousel"
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto py-4 lg:gap-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {CAPABILITIES.map((capability, index) => (
            <Card key={capability.title} capability={capability} index={index} />
          ))}
          <div className="w-1 shrink-0" aria-hidden />
        </div>

        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 z-[5] w-10 bg-gradient-to-r from-paper to-transparent transition-opacity duration-300 sm:w-16 lg:w-24",
            canScrollLeft ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 z-[5] w-10 bg-gradient-to-l from-paper to-transparent transition-opacity duration-300 sm:w-16 lg:w-24",
            canScrollRight ? "opacity-100" : "opacity-0",
          )}
        />

        <ArrowButton
          direction="left"
          onClick={() => scrollByCard(-1)}
          disabled={!canScrollLeft}
        />
        <ArrowButton
          direction="right"
          onClick={() => scrollByCard(1)}
          disabled={!canScrollRight}
        />
        </div>
      </div>
    </section>
  );
}
