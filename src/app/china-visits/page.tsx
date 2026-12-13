import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion/reveal";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Included } from "@/components/visits/included";
import { Itinerary } from "@/components/visits/itinerary";
import { TripScene } from "@/components/visits/trip-scene";
import { VisitEnquiry } from "@/components/visits/visit-enquiry";
import { MEDIA } from "@/lib/media";

export const metadata: Metadata = {
  title: "China visits",
  description:
    "Visiting China for business? Droppershub hosts you and manages everything on the ground.",
};

// Draft copy: the owner must review every line before launch.
export default function ChinaVisitsPage() {
  return (
    <>
      <SiteHeader overHero />
      <main>
        <section className="band relative isolate overflow-hidden">
          <Image
            src={MEDIA.portDay.src}
            alt=""
            fill
            priority
            quality={62}
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-band via-band/85 to-band/30" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-band to-transparent" />
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-band/90 to-transparent" />
          <div className="relative mx-auto max-w-[1320px] px-4 py-28 sm:px-6 lg:py-40">
            <Reveal blur>
              <p className="eyebrow">China visits</p>
              <h1 className="display mt-6 max-w-5xl text-4xl text-onband sm:text-5xl lg:text-6xl">
                Visit China.
                <br />
                <span className="text-onband-muted">We manage everything on the ground.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-onband-muted">
                Meet your suppliers face to face without the logistics. Our team in Guangzhou plans
                the trip, hosts you and handles the details, so the week is about your business.
              </p>
              <div className="mt-10">
                <VisitEnquiry />
              </div>
            </Reveal>
          </div>
        </section>

        <TripScene />
        <Included />
        <Itinerary />

        <section className="band bg-band" aria-labelledby="visit-cta-heading">
          <div className="mx-auto max-w-[1320px] px-4 py-24 text-center sm:px-6">
            <Reveal>
              <h2
                id="visit-cta-heading"
                className="display mx-auto max-w-2xl text-3xl text-onband sm:text-4xl"
              >
                Tell us when you are coming. We will plan the rest.
              </h2>
              <div className="mt-8 flex justify-center">
                <VisitEnquiry />
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
