import { ImageResponse } from "next/og";

const NAVY = "#123651";
const PAPER = "#f8fafc";
const SKY = "#5cb8ee";
const MUTED = "#c4d9df";

/** The 1200×630 share card: wordmark, the hero line and the three service words. */
export function renderOgCard(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: `linear-gradient(135deg, ${NAVY} 0%, #0b2436 100%)`,
          color: PAPER,
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <svg width="72" height="72" viewBox="0 0 24 24">
            <rect x="9" y="4" width="12" height="4.25" rx="1.25" fill={SKY} />
            <rect x="5" y="9.875" width="16" height="4.25" rx="1.25" fill={PAPER} />
            <rect x="3" y="15.75" width="18" height="4.25" rx="1.25" fill={PAPER} />
          </svg>
          <div style={{ display: "flex", marginLeft: 24, fontSize: 52, fontWeight: 800 }}>
            Droppers<span style={{ color: SKY }}>hub</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>
            Send us the link. We&apos;ll handle China.
          </div>
          <div style={{ display: "flex", marginTop: 32, fontSize: 34, color: MUTED }}>
            Sourcing · Inspection · Freight
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
