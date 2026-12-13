"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, type MotionValue } from "motion/react";
import { cn } from "@/lib/cn";
import { LANES, journeyState } from "@/lib/globe";
import { GlobePoster } from "./globe-poster";
import { useSceneCapability } from "./use-scene-capability";
import type { GlobeEngine } from "./globe-engine";

interface SceneCanvasProps {
  className?: string;
  /** Scroll progress 0..1. Present = journey mode; absent = hero mode. */
  progress?: MotionValue<number>;
  destinationId?: string;
  /** Fraction of the visible width to move the planet right (wide screens only). */
  shiftX?: number;
}

/**
 * Shows the poster immediately and, if the device can take it, loads the 3D
 * engine only once the scene is near the viewport, then fades it in over the
 * poster. Off-screen or hidden tabs stop the render loop.
 */
export function SceneCanvas({ className, progress, destinationId, shiftX }: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GlobeEngine | null>(null);
  const [ready, setReady] = useState(false);

  const capable = useSceneCapability();
  const near = useInView(containerRef, { once: true, margin: "300px" });
  const visible = useInView(containerRef, { margin: "100px" });

  // Load and create the engine (client only, never in the initial bundle).
  useEffect(() => {
    if (!capable || !near || !canvasRef.current) return;
    let cancelled = false;
    let engine: GlobeEngine | null = null;

    import("./globe-engine")
      .then(({ createGlobeEngine }) => {
        if (cancelled || !canvasRef.current) return;
        engine = createGlobeEngine(canvasRef.current, { shiftX });
        engineRef.current = engine;
        setReady(true);
      })
      .catch(() => {
        // WebGL context could not be created: the poster simply stays.
      });

    const onResize = () => engine?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      engine?.dispose();
      engineRef.current = null;
      setReady(false);
    };
    // shiftX is fixed per mount, so it is deliberately not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capable, near]);

  // Run only while on screen and the tab is visible.
  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine) return;
    const sync = () => {
      if (visible && !document.hidden) engine.start();
      else engine.stop();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [ready, visible]);

  // Journey mode: follow the scroll progress and the chosen destination.
  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine) return;
    if (!progress) {
      engine.setJourney(null);
      return;
    }
    const lane = LANES.find((l) => l.id === destinationId) ?? LANES[0];
    engine.setDestination(lane.id);
    const apply = () => engine.setJourney(journeyState(progress.get(), lane));
    apply();
    return progress.on("change", apply);
  }, [ready, progress, destinationId]);

  return (
    <div ref={containerRef} aria-hidden className={cn("relative", className)}>
      <GlobePoster
        className={cn("absolute inset-0 transition-opacity duration-700", ready && "opacity-0")}
      />
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700",
          ready ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
