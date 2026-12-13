"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plane, Ship, type LucideIcon } from "lucide-react";
import { animate, motion, useInView, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { Reveal } from "@/components/motion/reveal";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { LANES, ORIGIN } from "@/lib/globe";
import { parseDayRange, raceSeconds, type DayRange } from "@/lib/transit";

const NONE: DayRange = { min: 0, max: 0 };

const ROUTES = LANES.map((lane) => ({
  id: lane.id,
  label: lane.label,
  region: lane.region,
  sea: parseDayRange(lane.sea) ?? NONE,
  air: parseDayRange(lane.air) ?? NONE,
}));

/** Bars share one scale, so air visibly beats sea and far lanes look far. */
const SCALE = Math.max(...ROUTES.map((r) => r.sea.max));

/** Destinations shown before "Show all". Keeps the section a sensible height. */
const INITIAL_VISIBLE = 6;

const range = (r: DayRange) => `${r.min}–${r.max}`;

/**
 * One lane of the race: a vehicle runs along its track while a day counter
 * climbs to the slowest typical transit time, then both rest at the finish.
 */
function Lane({
  icon: Icon,
  label,
  progress,
  days: dayRange,
}: {
  icon: LucideIcon;
  label: string;
  progress: MotionValue<number>;
  days: DayRange;
}) {
  const days = useTransform(progress, (v) => Math.round(v * dayRange.max));
  const along = useTransform(progress, (v) => `${v * 100}%`);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-onband-muted">
          <Icon className="size-4" aria-hidden />
          {label}
        </span>
        <span className="font-mono text-sm text-onband">
          <motion.span className="tabular-nums">{days}</motion.span> days
          <span className="ml-2 text-xs text-onband-faint">typically {range(dayRange)}</span>
        </span>
      </div>

      {/* The room either side lets the vehicle sit fully inside at both ends. */}
      <div aria-hidden className="relative mx-[18px] mt-3 h-10">
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-onband/20" />
        <motion.div
          className="absolute left-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-band-accent"
          style={{ width: along }}
        />
        <span className="absolute right-0 top-1/2 size-2.5 -translate-y-1/2 translate-x-1/2 rounded-full border-2 border-onband/40" />
        <motion.span
          className="absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-band-accent text-band shadow-lift"
          style={{ left: along }}
        >
          <Icon className="size-4" />
        </motion.span>
      </div>
    </div>
  );
}

export function RouteRace() {
  const [selected, setSelected] = useState(ROUTES[0].id);
  const route = ROUTES.find((r) => r.id === selected) ?? ROUTES[0];
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? ROUTES : ROUTES.slice(0, INITIAL_VISIBLE);

  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { once: true, amount: 0.35 });
  const reduced = useReducedMotion();

  // Resting at the finish is the default (server HTML, no JavaScript, reduced
  // motion). The race only runs once the card is on screen, and again whenever
  // a different destination is chosen.
  const air = useMotionValue(1);
  const sea = useMotionValue(1);
  useEffect(() => {
    if (!inView || reduced) {
      air.set(1);
      sea.set(1);
      return;
    }
    air.set(0);
    sea.set(0);
    const a = animate(air, 1, { duration: raceSeconds(route.air.max), ease: "linear" });
    const s = animate(sea, 1, { duration: raceSeconds(route.sea.max), ease: "linear" });
    return () => {
      a.stop();
      s.stop();
    };
  }, [inView, reduced, route, air, sea]);

  return (
    <section
      id="network"
      aria-labelledby="network-heading"
      className="band dot-field relative isolate overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-band via-band-soft to-band" />

      <div className="relative mx-auto grid max-w-[1320px] gap-14 px-4 py-24 sm:px-6 lg:grid-cols-[minmax(0,34%)_minmax(0,1fr)] lg:gap-16 lg:py-32">
        <Reveal direction="left">
          <p className="eyebrow">Where we ship</p>
          <h2 id="network-heading" className="display mt-4 text-3xl text-onband sm:text-4xl">
            One origin.
            <br />
            Sixteen destinations.
          </h2>
          <p className="mt-6 max-w-md text-base leading-relaxed text-onband-muted">
            Everything leaves from our Guangzhou warehouse, consolidated into one shipment. Pick a
            destination and see how long it takes by sea and by air.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-onband-faint">
            Indicative door-to-port figures for planning. Your quote states the actual carrier,
            service and transit time.
          </p>
          <ButtonLink href="/quote" size="lg" className="mt-8">
            Price your lane
          </ButtonLink>
        </Reveal>

        <div>
          <div
            ref={cardRef}
            className="rounded-lg border border-onband/10 bg-onband/5 p-5 backdrop-blur-sm sm:p-7"
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-onband-muted">
              {ORIGIN.label} <span aria-hidden>→</span>{" "}
              <span className="text-onband">{route.label}</span>
              <span className="ml-2 text-onband-faint">{route.region}</span>
            </p>
            <div className="mt-6 space-y-7" aria-live="polite">
              <Lane icon={Plane} label="Air" progress={air} days={route.air} />
              <Lane icon={Ship} label="Sea" progress={sea} days={route.sea} />
            </div>
          </div>

          <div className="mt-8 flex items-baseline justify-between">
            <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-onband-muted">
              Choose a destination
            </h3>
            <p className="text-xs text-onband-faint">Top bar sea · bottom bar air</p>
          </div>
          <ul className="mt-3 divide-y divide-onband/10 border-y border-onband/10">
            {visible.map((r, index) => {
              const active = r.id === selected;
              return (
                <Reveal as="li" key={r.id} delay={Math.min(index, INITIAL_VISIBLE) * 0.04}>
                  <button
                    type="button"
                    onClick={() => setSelected(r.id)}
                    aria-pressed={active}
                    className="grid min-h-14 w-full grid-cols-[6.5rem_minmax(0,1fr)_5.5rem] items-center gap-4 px-1 py-2 text-left transition-colors hover:bg-onband/5 sm:grid-cols-[8rem_minmax(0,1fr)_6.5rem]"
                  >
                    <span>
                      <span
                        className={cn(
                          "block text-sm font-medium",
                          active ? "text-onband" : "text-onband-muted",
                        )}
                      >
                        {r.label}
                      </span>
                      <span className="block text-xs text-onband-faint">{r.region}</span>
                    </span>
                    <span className="flex flex-col gap-1.5" aria-hidden>
                      <span className="h-1.5 rounded-full bg-onband/10">
                        <span
                          className={cn(
                            "block h-full rounded-full transition-colors duration-300",
                            active ? "bg-band-accent" : "bg-onband/35",
                          )}
                          style={{ width: `${(r.sea.max / SCALE) * 100}%` }}
                        />
                      </span>
                      <span className="h-1 rounded-full bg-onband/10">
                        <span
                          className={cn(
                            "block h-full rounded-full transition-colors duration-300",
                            active ? "bg-onband" : "bg-onband/25",
                          )}
                          style={{ width: `${(r.air.max / SCALE) * 100}%` }}
                        />
                      </span>
                    </span>
                    <span className="text-right font-mono text-xs leading-5 tabular-nums">
                      <span className={cn("block", active ? "text-onband" : "text-onband-muted")}>
                        {range(r.sea)}d sea
                      </span>
                      <span className="block text-onband-faint">{range(r.air)}d air</span>
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </ul>
          {ROUTES.length > INITIAL_VISIBLE && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md px-1 font-mono text-xs uppercase tracking-[0.16em] text-band-accent transition-colors hover:text-onband"
            >
              {showAll ? "Show fewer" : `Show all ${ROUTES.length} destinations`}
              <ChevronDown
                className={cn("size-4 transition-transform", showAll && "rotate-180")}
                aria-hidden
              />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
