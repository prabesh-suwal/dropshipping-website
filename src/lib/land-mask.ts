import { LAND_MASK_BASE64, LAND_MASK_HEIGHT, LAND_MASK_WIDTH } from "./land-mask-data";

let bits: Uint8Array | null = null;

function decode(): Uint8Array {
  if (!bits) {
    const binary = atob(LAND_MASK_BASE64);
    bits = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  }
  return bits;
}

/** True when the 1.5 degree cell containing this point is land. */
export function isLand(lat: number, lon: number): boolean {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  const col = Math.min(LAND_MASK_WIDTH - 1, Math.floor(((wrapped + 180) / 360) * LAND_MASK_WIDTH));
  const row = Math.min(
    LAND_MASK_HEIGHT - 1,
    Math.max(0, Math.floor(((90 - lat) / 180) * LAND_MASK_HEIGHT)),
  );
  const i = row * LAND_MASK_WIDTH + col;
  return (decode()[i >> 3] & (1 << (i & 7))) !== 0;
}
