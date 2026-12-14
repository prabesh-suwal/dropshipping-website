// One-off: node scripts/make-brand-assets.mjs
// Draws the Droppershub mark once and writes every raster/vector icon from it.
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const NAVY = "#123651";
const PAPER = "#f8fafc";
const SKY = "#5cb8ee";

function mark(radius) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
<rect width="24" height="24" rx="${radius}" fill="${NAVY}"/>
<rect x="9" y="4" width="12" height="4.25" rx="1.25" fill="${SKY}"/>
<rect x="5" y="9.875" width="16" height="4.25" rx="1.25" fill="${PAPER}"/>
<rect x="3" y="15.75" width="18" height="4.25" rx="1.25" fill="${PAPER}"/>
</svg>
`;
}

async function png(svg, size, file) {
  // density scales the 24-unit viewBox so the bars are drawn at full resolution, not upscaled.
  await sharp(Buffer.from(svg), { density: (72 * size) / 24 })
    .resize(size, size)
    .png()
    .toFile(file);
}

writeFileSync("src/app/icon.svg", mark(5));
await png(mark(5), 192, "src/app/icon.png");
await png(mark(0), 180, "src/app/apple-icon.png"); // square and opaque, as Apple expects
await png(mark(0), 512, "public/logo.png"); // referenced by Organization JSON-LD
console.log("wrote icon.svg, icon.png, apple-icon.png, logo.png");
