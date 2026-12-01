import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";

/**
 * Figures a buyer can check us against. Every one is a capability claim we
 * would have to stand behind, not a vanity number — if any of these stops
 * being true, change it here rather than quietly leaving it up.
 */
const STATS = [
  { value: 7, suffix: "", label: "Marketplaces read automatically", sub: "1688, Taobao, Tmall, Alibaba, AliExpress, JD, Pinduoduo" },
  { value: 40, suffix: "+", label: "Destination countries", sub: "Across the Americas, Europe, Africa, Asia and the Pacific" },
  { value: 24, suffix: "h", label: "Quote turnaround", sub: "Itemised, with assumptions and exclusions stated" },
  { value: 100, suffix: "%", label: "Orders inspected before shipping", sub: "Counted, checked against spec and photographed" },
];

export function Stats() {
  return (
    <section
      className="on-dark dot-field border-t border-hairline-dark bg-abyss-soft"
      aria-labelledby="stats-heading"
    >
      <h2 id="stats-heading" className="sr-only">
        HAMROCARGO in numbers
      </h2>

      <div className="mx-auto grid max-w-[1180px] gap-px bg-hairline-dark px-5 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
        {STATS.map((stat, index) => (
          <Reveal
            key={stat.label}
            delay={index * 0.08}
            className="bg-abyss-soft px-1 py-9 lg:px-6"
          >
            <p className="font-display text-[2.75rem] font-extrabold tabular-nums tracking-[-0.03em] text-onabyss">
              <CountUp to={stat.value} suffix={stat.suffix} />
            </p>
            <p className="mt-2 text-[0.9375rem] font-medium text-onabyss">{stat.label}</p>
            <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-onabyss-faint">{stat.sub}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
