import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { MEDIA } from "@/lib/media";

// Draft copy for owner review.
const POINTS = [
  "Factories and suppliers lined up before you land",
  "Our team and an interpreter beside you",
  "Travel and logistics handled end to end",
];

export function ChinaVisitsTeaser() {
  return (
    <section aria-labelledby="visits-heading" className="overflow-x-clip border-t border-hairline bg-surface">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:gap-20">
        <Reveal direction="left">
          <p className="eyebrow">China visits</p>
          <h2 id="visits-heading" className="display mt-4 text-3xl sm:text-4xl">
            Prefer to see it yourself?
            <br />
            We host you.
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-muted">
            Come to China and meet your suppliers face to face. We manage everything on the ground
            so the trip is about the business, not the logistics.
          </p>
          <ul className="mt-6 space-y-2 text-base text-ink">
            {POINTS.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-teal" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <ButtonLink href="/china-visits" variant="secondary" size="lg" className="mt-8">
            Plan a China visit
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </Reveal>

        <Reveal direction="right" delay={0.1}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg shadow-lift">
            <Image
              src={MEDIA.factoryAssembly.src}
              alt={MEDIA.factoryAssembly.alt}
              fill
              sizes="(min-width: 1024px) 48vw, 100vw"
              className="object-cover"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
