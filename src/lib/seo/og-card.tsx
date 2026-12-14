import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

const NAVY = "#123651";
const PAPER = "#f8fafc";
const MUTED = "#c4d9df";

const LOGO_WIDTH = 520;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * BRAND.lockup.height) / BRAND.lockup.width);

/** The light logo, inlined: the card is rendered by satori, which cannot fetch a relative URL. */
function logoDataUri(): string {
  const file = path.join(process.cwd(), "public", "brand", "logo-light.png");
  return `data:image/png;base64,${readFileSync(file).toString("base64")}`;
}

/** The 1200×630 share card: the logo, the hero line and the three service words. */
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
        <div style={{ display: "flex" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- satori renders this, not the browser */}
          <img src={logoDataUri()} width={LOGO_WIDTH} height={LOGO_HEIGHT} alt="" />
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
