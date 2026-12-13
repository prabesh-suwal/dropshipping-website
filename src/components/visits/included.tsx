import { Car, Factory, Handshake, Languages, Plane, ShieldCheck, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

// Draft copy for owner review.
const ITEMS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Plane, title: "Arrival and departure", body: "Airport pickup and drop-off, hotel suggestions and a clear plan for each day." },
  { icon: Factory, title: "Factory and supplier visits", body: "Sites arranged in advance, chosen from suppliers we have already checked." },
  { icon: Languages, title: "Interpreter and local team", body: "Our team and an interpreter stay with you, so nothing is lost in translation." },
  { icon: Handshake, title: "Negotiation with you", body: "We negotiate at your volume and show you where each price comes from." },
  { icon: ShieldCheck, title: "Inspection on the spot", body: "Samples and goods checked against your specification before you decide." },
  { icon: Car, title: "Travel inside China", body: "Transfers between cities, sites and meetings handled for you." },
];

export function Included() {
  return (
    <section aria-labelledby="included-heading" className="overflow-x-clip bg-paper">
      <div className="mx-auto max-w-[1320px] px-4 py-24 sm:px-6">
        <Reveal>
          <p className="eyebrow">What we manage</p>
          <h2 id="included-heading" className="display mt-4 max-w-2xl text-3xl sm:text-4xl">
            You bring the questions. We handle everything else.
          </h2>
        </Reveal>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map(({ icon: Icon, title, body }, i) => (
            <Reveal
              as="li"
              key={title}
              delay={i * 0.04}
              className="lift rounded-lg bg-surface p-6 shadow-card"
            >
              <span className="grid size-11 place-items-center rounded-md bg-surface-sunk text-ink-soft">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-ink-muted">{body}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
