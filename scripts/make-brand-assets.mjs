// node scripts/make-brand-assets.mjs
//
// Builds every logo asset from the one source file, scripts/brand-source/logo.png
// (the full logo on a transparent background, with a lot of empty padding and a
// stray speck under the wordmark). Re-run it if that file changes; commit the output.
//
// Writes:
//   public/brand/logo.png         full logo, navy wordmark   (for light surfaces)
//   public/brand/logo-light.png   full logo, light wordmark  (for dark surfaces)
//   public/brand/mark.png         the box on its own, navy   (light surfaces)
//   public/brand/mark-light.png   the box on its own, light  (dark surfaces)
//   public/logo.png               512px square tile, Organization JSON-LD logo
//   src/app/icon.png, src/app/apple-icon.png   favicon and touch icon
//   src/lib/brand.ts              pixel sizes of the files above, for <Image width/height>
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const SOURCE = "scripts/brand-source/logo.png";
const ALPHA_MIN = 24; // a pixel counts as ink above this alpha
const MIN_AREA = 300; // connected pieces smaller than this are specks, not logo
const PAD = 6;
// The empty column run between the box and the "D" (found by inspection: x 403-415).
const MARK_WORD_SPLIT = 409;

const NAVY = [8, 48, 80];
const TEAL = [0, 168, 168];
const LIGHT = [244, 249, 252]; // what navy becomes on a dark surface

const { data, info } = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;

// --- 1. label connected pieces of ink, so specks can be dropped ------------------------------
const label = new Int32Array(W * H);
const areas = [0];
const boxes = [null];
const queue = new Int32Array(W * H);
for (let start = 0; start < W * H; start++) {
  if (label[start] || data[start * 4 + 3] <= ALPHA_MIN) continue;
  const id = areas.length;
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  label[start] = id;
  let area = 0;
  const box = { x0: W, y0: H, x1: 0, y1: 0 };
  while (head < tail) {
    const p = queue[head++];
    const x = p % W;
    const y = (p / W) | 0;
    area++;
    if (x < box.x0) box.x0 = x;
    if (x > box.x1) box.x1 = x;
    if (y < box.y0) box.y0 = y;
    if (y > box.y1) box.y1 = y;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (label[q] || data[q * 4 + 3] <= ALPHA_MIN) continue;
        label[q] = id;
        queue[tail++] = q;
      }
    }
  }
  areas.push(area);
  boxes.push(box);
}

const clean = Buffer.from(data);
let removed = 0;
for (let id = 1; id < areas.length; id++) {
  if (areas[id] >= MIN_AREA) continue;
  removed++;
  const b = boxes[id];
  console.log(`removed speck: ${areas[id]}px at x ${b.x0}-${b.x1}, y ${b.y0}-${b.y1}`);
  for (let y = Math.max(0, b.y0 - 4); y <= Math.min(H - 1, b.y1 + 4); y++) {
    for (let x = Math.max(0, b.x0 - 4); x <= Math.min(W - 1, b.x1 + 4); x++) clean[(y * W + x) * 4 + 3] = 0;
  }
}
console.log(`pieces: ${areas.length - 1}, specks removed: ${removed}`);

// --- 2. a light copy: navy becomes near-white, teal stays, blends stay smooth ----------------
function lightCopy(buf) {
  const out = Buffer.from(buf);
  const span = TEAL.map((v, i) => v - NAVY[i]);
  const spanLen = span.reduce((s, v) => s + v * v, 0);
  for (let i = 0; i < W * H; i++) {
    if (out[i * 4 + 3] === 0) continue;
    const c = [out[i * 4], out[i * 4 + 1], out[i * 4 + 2]];
    // 0 = pure navy, 1 = pure teal, anything between is an antialiased edge.
    const t = Math.min(1, Math.max(0, c.reduce((s, v, k) => s + (v - NAVY[k]) * span[k], 0) / spanLen));
    for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(LIGHT[k] + (TEAL[k] - LIGHT[k]) * t);
  }
  return out;
}

// --- 3. crop ---------------------------------------------------------------------------------
function inkBounds(x0, x1) {
  let b = { x0: W, y0: H, x1: 0, y1: 0 };
  for (let y = 0; y < H; y++) {
    for (let x = x0; x <= x1; x++) {
      if (clean[(y * W + x) * 4 + 3] <= ALPHA_MIN) continue;
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
    }
  }
  return { left: Math.max(0, b.x0 - PAD), top: Math.max(0, b.y0 - PAD), width: b.x1 - b.x0 + 1 + 2 * PAD, height: b.y1 - b.y0 + 1 + 2 * PAD };
}
const lockupBox = inkBounds(0, W - 1);
const markBox = inkBounds(0, MARK_WORD_SPLIT - 1);
// Clip so padding never reaches past the image.
for (const b of [lockupBox, markBox]) {
  b.width = Math.min(b.width, W - b.left);
  b.height = Math.min(b.height, H - b.top);
}

const raw = { raw: { width: W, height: H, channels: 4 } };
const dark = sharp(clean, raw);
const light = sharp(lightCopy(clean), raw);

async function write(pipeline, box, file) {
  await pipeline.clone().extract(box).png({ compressionLevel: 9 }).toFile(file);
  return { width: box.width, height: box.height };
}

// The mark is cut out of the clean image, so the wordmark's "D" cannot leak into it.
const lockup = await write(dark, lockupBox, "public/brand/logo.png");
await write(light, lockupBox, "public/brand/logo-light.png");
const mark = await write(dark, markBox, "public/brand/mark.png");
await write(light, markBox, "public/brand/mark-light.png");

// --- 4. square tiles: the mark centred on white ----------------------------------------------
async function tile(size, file, { rounded }) {
  const inner = Math.round(size * 0.68);
  const markPng = await sharp("public/brand/mark.png")
    .resize({ width: inner, height: inner, fit: "inside" })
    .toBuffer();
  let img = sharp({ create: { width: size, height: size, channels: 4, background: "#ffffff" } }).composite([
    { input: markPng, gravity: "centre" },
  ]);
  if (rounded) {
    const r = Math.round(size * 0.22);
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="#fff"/></svg>`,
    );
    img = sharp(await img.png().toBuffer()).composite([{ input: mask, blend: "dest-in" }]);
  }
  await img.png({ compressionLevel: 9 }).toFile(file);
}
await tile(512, "public/logo.png", { rounded: false });
await tile(192, "src/app/icon.png", { rounded: true });
await tile(180, "src/app/apple-icon.png", { rounded: false }); // square and opaque, as Apple expects

// --- 5. sizes for <Image width/height> -------------------------------------------------------
writeFileSync(
  "src/lib/brand.ts",
  `// Generated by scripts/make-brand-assets.mjs. Do not edit by hand.
export const BRAND = {
  lockup: { width: ${lockup.width}, height: ${lockup.height} },
  mark: { width: ${mark.width}, height: ${mark.height} },
} as const;
`,
);
console.log("lockup", lockup, "mark", mark);
