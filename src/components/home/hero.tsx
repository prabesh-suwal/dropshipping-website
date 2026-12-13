import Image from "next/image";
import { HeroCapture } from "@/components/quote/hero-capture";
import { SceneCanvas } from "@/components/scene/scene-canvas";
import { MEDIA } from "@/lib/media";

export function Hero() {
  return (
    <section className="on-dark relative isolate overflow-hidden">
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
      {/* The photograph is already a night shot, so the darkness is in the
          image rather than something we add. It runs at full opacity and the
          scrim only does what it must: solid behind the headline on the left,
          gone by the right edge so the lit cranes stay legible. Dimming it
          further turned a container terminal into grey fog. On narrow screens
          that left-to-right scrim would cover nearly the whole photo, so
          mobile darkens the top instead and lets the image show below. */}
      <div className="absolute inset-0 bg-gradient-to-b from-abyss/90 via-abyss/35 to-abyss/10 lg:hidden" />
      <div className="absolute inset-0 hidden bg-gradient-to-r from-abyss via-abyss/80 to-abyss/10 lg:block" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_18%,rgba(237,242,249,0.10),transparent_55%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-abyss to-transparent" />

      {/* Right-hand side of the hero, behind the content. On narrow screens it
          sits low and behind the copy so it never fights the headline. */}
      <SceneCanvas className="pointer-events-none absolute -right-[22%] top-[6%] h-[62%] w-[88%] opacity-40 sm:-right-[10%] sm:h-[80%] sm:w-[60%] sm:opacity-100 lg:right-[3%] lg:top-1/2 lg:h-[100%] lg:w-[48%] lg:-translate-y-1/2" />

      <div className="relative mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:py-28">
        <HeroCapture />
      </div>
    </section>
  );
}
