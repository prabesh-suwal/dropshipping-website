import Image from "next/image";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { MEDIA } from "@/lib/media";

export function ClosingCta() {
  return (
    <section className="on-dark relative isolate overflow-hidden">
      <Image
        src={MEDIA.cranesNight.src}
        alt=""
        fill
        quality={62}
        sizes="100vw"
        className="object-cover opacity-70"
      />
      {/* Another night shot — same rule as the hero. The scrim is a vignette
          that protects the centred type, not a blanket over the picture. */}
      <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/75 to-abyss/60" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,17,31,0.88)_0%,transparent_72%)]" />

      <div className="relative mx-auto max-w-[1180px] px-5 py-28 text-center sm:px-8 lg:py-36">
        <Reveal>
          <p className="eyebrow !text-teal">Start here</p>
          <h2 className="display mx-auto mt-5 max-w-3xl text-[2.25rem] text-onabyss sm:text-[3rem]">
            You already know what you want. Send it over.
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-onabyss-muted">
            A link, a photo, or a sentence describing it. No account, no commitment, and no charge
            for the quote.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink href="/quote" size="lg">
              Request a quote
            </ButtonLink>
            <ButtonLink
              href="/how-it-works"
              size="lg"
              variant="secondary"
              className="border-white/25 bg-white/5 text-onabyss hover:border-white/40 hover:bg-white/10"
            >
              See how it works
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
