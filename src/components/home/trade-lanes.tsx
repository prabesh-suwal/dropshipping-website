import { Reveal } from "@/components/motion/reveal";
import { ShipmentDot } from "@/components/visuals/shipment-dot";
import { ButtonLink } from "@/components/ui/button";

/**
 * The lane network, drawn as a schematic rather than a map.
 *
 * A deliberately abstract diagram is the honest choice here: a geographic
 * world map implies port-level coverage and real-time vessel positions we
 * cannot yet back up. A schematic says "these are the corridors we run"
 * without overclaiming. Swap it for a real map when there is live lane data
 * worth plotting.
 *
 * All motion is SVG/CSS on the compositor, and stops under
 * prefers-reduced-motion via the global rule.
 */

interface Lane {
  label: string;
  region: string;
  /** Destination y in the 900×420 viewBox. */
  y: number;
  sea: string;
  air: string;
}

const LANES: Lane[] = [
  { label: "Rotterdam", region: "Europe", y: 48, sea: "30–38 days", air: "5–8 days" },
  { label: "Los Angeles", region: "US West", y: 118, sea: "18–25 days", air: "4–7 days" },
  { label: "New York", region: "US East", y: 188, sea: "28–35 days", air: "5–8 days" },
  { label: "Jebel Ali", region: "Middle East", y: 258, sea: "16–22 days", air: "4–6 days" },
  { label: "Kathmandu", region: "Nepal", y: 328, sea: "25–35 days", air: "5–9 days" },
  { label: "Sydney", region: "Australia", y: 392, sea: "18–24 days", air: "5–8 days" },
];

const ORIGIN = { x: 86, y: 210 };
const DEST_X = 742;

function lanePath(y: number): string {
  return `M ${ORIGIN.x} ${ORIGIN.y} C 320 ${ORIGIN.y}, 440 ${y}, ${DEST_X} ${y}`;
}

export function TradeLanes() {
  return (
    <section
      id="network"
      className="on-dark dot-field relative isolate overflow-hidden"
      aria-labelledby="network-heading"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-abyss via-abyss-soft to-abyss" />

      <div className="relative mx-auto max-w-[1180px] px-5 py-24 sm:px-8 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,34%)_minmax(0,1fr)] lg:gap-16">
          <Reveal direction="left">
            <p className="eyebrow !text-teal">Where we ship</p>
            <h2 id="network-heading" className="display mt-4 text-[2rem] text-onabyss sm:text-[2.5rem]">
              One origin.
              <br />
              Forty destinations.
            </h2>
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-onabyss-muted">
              Everything starts at our Guangzhou warehouse, where orders from different suppliers
              are consolidated into a single shipment before they leave China. That consolidation
              is where most of the freight saving comes from.
            </p>
            <p className="mt-4 text-[0.8125rem] leading-relaxed text-onabyss-faint">
              Transit ranges below are indicative door-to-port figures for planning. Your quote
              states the actual carrier, service and transit time for your shipment.
            </p>
            <div className="mt-8">
              <ButtonLink href="/quote" size="md">
                Price your lane
              </ButtonLink>
            </div>
          </Reveal>

          <Reveal direction="right" delay={0.1}>
            {/* ---- The schematic ------------------------------- */}
            <svg
              viewBox="0 0 900 440"
              className="w-full overflow-visible"
              role="img"
              aria-label="Schematic of shipping lanes from Guangzhou to six destination regions"
            >
              <defs>
                <linearGradient id="lane-stroke" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="var(--color-teal)" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="var(--color-teal)" stopOpacity="0.12" />
                </linearGradient>
              </defs>

              {LANES.map((lane, index) => (
                <g key={lane.label}>
                  <path
                    d={lanePath(lane.y)}
                    fill="none"
                    stroke="url(#lane-stroke)"
                    strokeWidth="1.25"
                    strokeDasharray="4 8"
                    style={{
                      animation: "route-dash 26s linear infinite",
                      animationDelay: `${index * -3}s`,
                    }}
                  />

                  {/* A shipment travelling the lane. Under reduced motion it
                      rests just short of the destination instead of vanishing,
                      so the diagram still shows traffic on every corridor. */}
                  <ShipmentDot
                    path={lanePath(lane.y)}
                    durationSeconds={7 + index * 1.4}
                    beginSeconds={index * 1.1}
                    restAt={{ x: DEST_X - 70, y: lane.y }}
                  />

                  {/* Destination node and labels. */}
                  <circle cx={DEST_X} cy={lane.y} r="4" fill="var(--color-onabyss)" />
                  <text
                    x={DEST_X + 16}
                    y={lane.y - 2}
                    fill="var(--color-onabyss)"
                    fontSize="15"
                    fontWeight="600"
                    fontFamily="var(--font-sans)"
                  >
                    {lane.label}
                  </text>
                  <text
                    x={DEST_X + 16}
                    y={lane.y + 16}
                    fill="var(--color-onabyss-faint)"
                    fontSize="11.5"
                    fontFamily="var(--font-mono)"
                    letterSpacing="0.06em"
                  >
                    {lane.region.toUpperCase()} · SEA {lane.sea}
                  </text>
                </g>
              ))}

              {/* Origin hub, pulsing. */}
              <circle
                cx={ORIGIN.x}
                cy={ORIGIN.y}
                r="10"
                fill="var(--color-cargo)"
                opacity="0.5"
                style={{
                  animation: "hub-pulse 2.8s ease-out infinite",
                  transformOrigin: `${ORIGIN.x}px ${ORIGIN.y}px`,
                }}
              />
              <circle cx={ORIGIN.x} cy={ORIGIN.y} r="7" fill="var(--color-cargo)" />
              <text
                x={ORIGIN.x}
                y={ORIGIN.y - 26}
                fill="var(--color-onabyss)"
                fontSize="15"
                fontWeight="700"
                textAnchor="middle"
                fontFamily="var(--font-sans)"
              >
                Guangzhou
              </text>
              <text
                x={ORIGIN.x}
                y={ORIGIN.y + 34}
                fill="var(--color-onabyss-faint)"
                fontSize="11.5"
                textAnchor="middle"
                fontFamily="var(--font-mono)"
                letterSpacing="0.08em"
              >
                CONSOLIDATION
              </text>
            </svg>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
