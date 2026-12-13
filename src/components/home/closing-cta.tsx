import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { MEDIA } from "@/lib/media";

export function ClosingCta() {
  return (
    <section className="band relative isolate overflow-hidden">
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
      <div className="absolute inset-0 bg-gradient-to-t from-band via-band/75 to-band/60" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--color-band)_88%,transparent)_0%,transparent_72%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_115%,color-mix(in_oklab,var(--color-onband)_8%,transparent),transparent_60%)]" />

      <div className="relative mx-auto max-w-[1320px] px-4 py-28 text-center sm:px-6 lg:py-36">
        <Reveal>
          <h2 className="display mx-auto max-w-3xl text-4xl text-onband sm:text-5xl">
            You already know what you want. Send it over.
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-onband-muted">
            A link, a photo, or a sentence describing it. No account, no commitment, and no charge
            for the quote.
          </p>

          <div className="mt-10 flex flex-col items-center gap-2">
            <ButtonLink href="/quote" size="lg">
              Request a quote
            </ButtonLink>
            {/* A way out for the undecided, but not a second button to weigh
                against the first. */}
            <Link
              href="/how-it-works"
              className="inline-flex min-h-11 items-center text-sm font-medium text-onband-muted underline-offset-4 transition-colors hover:text-onband hover:underline"
            >
              Not sure yet? See how it works
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
