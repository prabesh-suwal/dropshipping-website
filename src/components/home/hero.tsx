import Image from "next/image";
import { HeroCapture } from "@/components/quote/hero-capture";
import { RouteField } from "@/components/visuals/route-field";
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
          further turned a container terminal into grey fog. */}
      <div className="absolute inset-0 bg-gradient-to-r from-abyss via-abyss/80 to-abyss/10" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-abyss to-transparent" />

      <RouteField className="pointer-events-none absolute inset-0 size-full opacity-80" />

      <div className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:py-28">
        <HeroCapture />
      </div>
    </section>
  );
}
