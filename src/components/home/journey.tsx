"use client";

import { useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { cn } from "@/lib/cn";
import { LANES } from "@/lib/globe";
import { SceneCanvas } from "@/components/scene/scene-canvas";
import { useSceneCapability } from "@/components/scene/use-scene-capability";
import { TradeLanes } from "./trade-lanes";

const STEPS = [
  {
    label: "Factory",
    title: "It starts at the factory",
    body: "We find who actually makes it, check them, and agree the price in Mandarin at your volume.",
  },
  {
    label: "Port",
    title: "Checked, then consolidated",
    body: "Goods arrive at our Guangzhou warehouse, are counted and inspected, and combine into one shipment.",
  },
  {
    label: "Ocean",
    title: "Moving, and tracked",
    body: "Sea, air or express, with customs paperwork prepared and duties estimated up front.",
  },
  {
    label: "Delivered",
    title: "At your door",
    body: "One itemised quote covered all of it. Indicative door-to-port transit for this lane is below.",
  },
] as const;

/**
 * Pinned scroll scene on devices that can run it; the existing lane schematic
 * everywhere else (and on the server, and during hydration).
 */
export function Journey() {
  const capable = useSceneCapability();
  return capable ? <PinnedJourney /> : <TradeLanes />;
}

function PinnedJourney() {
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const [stage, setStage] = useState(0);
  const [destId, setDestId] = useState<string>(LANES[0].id);

  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setStage(Math.min(3, Math.max(0, Math.floor(v * 4)))),
  );

  const lane = LANES.find((l) => l.id === destId) ?? LANES[0];
  const step = STEPS[stage];

  return (
    <section id="network" aria-labelledby="journey-heading" className="on-dark relative bg-abyss">
      {/* Tall track: the stage inside sticks while this scrolls past. */}
      <div ref={trackRef} className="relative h-[420vh]">
        <div className="sticky top-0 grid h-dvh items-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-abyss via-abyss-soft to-abyss" />
          <SceneCanvas
            className="pointer-events-none absolute inset-0 opacity-70 lg:opacity-100"
            shiftX={0.2}
            progress={scrollYProgress}
            destinationId={destId}
          />

          <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 pt-16 sm:px-6">
            <div className="max-w-md">
              <p className="eyebrow">Where we ship</p>
              <h2 id="journey-heading" className="display mt-4 text-3xl text-onabyss sm:text-4xl">
                One origin.
                <br />
                Forty destinations.
              </h2>

              <div aria-live="polite" className="mt-8 min-h-[9.5rem]">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-bright">
                  {String(stage + 1).padStart(2, "0")} · {step.label}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-onabyss">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-onabyss-muted">{step.body}</p>
                {stage === 3 && (
                  <p className="mt-3 font-mono text-sm text-onabyss">
                    {lane.label}: sea {lane.sea} · air {lane.air}
                  </p>
                )}
              </div>

              <ol className="mt-6 flex gap-2" aria-label="Journey progress">
                {STEPS.map((s, i) => (
                  <li
                    key={s.label}
                    aria-current={i === stage ? "step" : undefined}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors duration-300",
                      i <= stage ? "bg-teal-bright" : "bg-white/15",
                    )}
                  />
                ))}
              </ol>

              <div className="mt-8">
                <p className="text-sm text-onabyss-muted">Choose a destination</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {LANES.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setDestId(l.id)}
                      aria-pressed={l.id === destId}
                      className={cn(
                        "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                        l.id === destId
                          ? "border-teal-bright bg-teal-bright/15 text-onabyss"
                          : "border-white/20 text-onabyss-muted hover:border-white/40 hover:text-onabyss",
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-onabyss-faint">
                  Indicative door-to-port figures for planning. Your quote states the actual
                  carrier, service and transit time.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
