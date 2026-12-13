"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useMotionValueEvent, useScroll } from "motion/react";
import { cn } from "@/lib/cn";
import { MEDIA } from "@/lib/media";
import { TRIP_STAGES, tripStage } from "@/lib/trip";
import { usePinnedMotion } from "@/components/scene/use-pinned-motion";

/**
 * The trip, told in four beats. With motion allowed it pins and crossfades one
 * photograph per beat as you scroll; without it (and on the server) the same
 * four beats are a plain list, so nothing is ever hidden behind an animation.
 */
export function TripScene() {
  return usePinnedMotion() ? <Pinned /> : <Static />;
}

function Heading() {
  return (
    <div className="max-w-xl">
      <p className="eyebrow">The trip</p>
      <h2 id="trip-heading" className="display mt-4 text-3xl text-onabyss sm:text-4xl">
        From the airport to the inspection table.
      </h2>
    </div>
  );
}

function Pinned() {
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const [stage, setStage] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStage(tripStage(v)));
  const current = TRIP_STAGES[stage];

  return (
    <section aria-labelledby="trip-heading" className="on-dark relative bg-abyss">
      <div ref={trackRef} className="relative h-[380vh]">
        <div className="sticky top-0 grid h-dvh items-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-abyss via-abyss-soft to-abyss" />
          <div className="relative z-10 mx-auto grid w-full max-w-[1320px] items-center gap-8 px-4 pt-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
            <div>
              <Heading />
              <div aria-live="polite" className="mt-8 min-h-[11rem]">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-bright">
                  {String(stage + 1).padStart(2, "0")} · {current.day}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-onabyss sm:text-2xl">
                  {current.title}
                </h3>
                <p className="mt-2 max-w-md text-base leading-relaxed text-onabyss-muted">
                  {current.body}
                </p>
              </div>
              <ol className="mt-6 flex max-w-md gap-2" aria-label="Trip progress">
                {TRIP_STAGES.map((s, i) => (
                  <li
                    key={s.id}
                    aria-current={i === stage ? "step" : undefined}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors duration-300",
                      i <= stage ? "bg-teal-bright" : "bg-white/15",
                    )}
                  />
                ))}
              </ol>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-lg shadow-lift lg:aspect-[5/4]">
              {TRIP_STAGES.map((s, i) => (
                <Image
                  key={s.id}
                  src={MEDIA[s.media].src}
                  alt={i === stage ? MEDIA[s.media].alt : ""}
                  fill
                  sizes="(min-width: 1024px) 52vw, 100vw"
                  className={cn(
                    "object-cover transition-opacity duration-700",
                    i === stage ? "opacity-100" : "opacity-0",
                  )}
                />
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-abyss/40 to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Static() {
  return (
    <section aria-labelledby="trip-heading" className="on-dark bg-abyss">
      <div className="mx-auto max-w-[1320px] px-4 py-24 sm:px-6">
        <Heading />
        <ol className="mt-12 grid gap-8 md:grid-cols-2">
          {TRIP_STAGES.map((s, i) => (
            <li key={s.id} className="overflow-hidden rounded-lg border border-white/10 bg-white/5">
              <div className="relative aspect-[16/10]">
                <Image
                  src={MEDIA[s.media].src}
                  alt={MEDIA[s.media].alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-bright">
                  {String(i + 1).padStart(2, "0")} · {s.day}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-onabyss">{s.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-onabyss-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
