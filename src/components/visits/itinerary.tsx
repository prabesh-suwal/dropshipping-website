import { Reveal } from "@/components/motion/reveal";
import { ITINERARY } from "@/lib/trip";

export function Itinerary() {
  return (
    <section
      aria-labelledby="itinerary-heading"
      className="overflow-x-clip border-t border-hairline bg-surface"
    >
      <div className="mx-auto grid max-w-[1320px] gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[minmax(0,34%)_minmax(0,1fr)] lg:gap-16">
        <Reveal direction="left">
          <p className="eyebrow">A sample week</p>
          <h2 id="itinerary-heading" className="display mt-4 text-3xl sm:text-4xl">
            Five days, planned around you.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            An example only. Your plan follows your products, your suppliers and how long you have.
          </p>
        </Reveal>
        <ol className="divide-y divide-hairline border-y border-hairline">
          {ITINERARY.map((d, i) => (
            <Reveal
              as="li"
              key={d.day}
              delay={i * 0.04}
              className="grid gap-1 py-5 sm:grid-cols-[6rem_1fr] sm:gap-6"
            >
              <span className="font-mono text-sm font-medium text-teal">{d.day}</span>
              <div>
                <h3 className="font-display text-lg font-bold text-ink">{d.title}</h3>
                <p className="mt-1 text-base text-ink-muted">{d.detail}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
