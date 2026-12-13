import Image from "next/image";
import { HeroCapture } from "@/components/quote/hero-capture";
import { SceneCanvas } from "@/components/scene/scene-canvas";
import { MEDIA } from "@/lib/media";

export function Hero() {
  return (
    <section className="band relative isolate overflow-hidden">
      {/* The photograph carries the mood; the gradient keeps the type legible.
          alt="" because the headline already says what this is — announcing
          the decoration would only add noise for a screen reader. */}
      <Image
        src={MEDIA.heroPortNight.src}
        alt=""
        fill
        priority
        quality={62}
        sizes="100vw"
        className="object-cover object-center"
      />
      {/* The photograph is a night shot. It runs at full opacity and the scrim
          (the band colour: light in day, navy in night) only does what it
          must: solid behind the headline on the left, gone by the right edge
          so the lit cranes stay legible. On narrow screens that left-to-right
          scrim would cover nearly the whole photo, so mobile fades from the
          top instead and lets the image show below. */}
      <div className="absolute inset-0 bg-gradient-to-b from-band/90 via-band/70 to-band/50 night:via-band/35 night:to-band/10 lg:hidden" />
      <div className="absolute inset-0 hidden bg-gradient-to-r from-band via-band/80 to-band/45 night:to-band/10 lg:block" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_18%,color-mix(in_oklab,var(--color-onband)_10%,transparent),transparent_55%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-band to-transparent" />
      {/* Keeps the transparent header legible over the photograph in both themes. */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-band/90 to-transparent" />

      {/* Right-hand side of the hero, behind the content. On narrow screens it
          sits low and behind the copy so it never fights the headline. */}
      <SceneCanvas className="pointer-events-none absolute -right-[22%] top-[6%] h-[62%] w-[88%] opacity-40 sm:-right-[10%] sm:h-[80%] sm:w-[60%] sm:opacity-100 lg:right-[3%] lg:top-1/2 lg:h-[100%] lg:w-[48%] lg:-translate-y-1/2" />

      <div className="relative mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:py-28">
        <HeroCapture />
      </div>
    </section>
  );
}
