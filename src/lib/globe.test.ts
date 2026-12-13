import { describe, expect, it } from "vitest";
import {
  LANES,
  ORIGIN,
  arcPoints,
  focusRotation,
  journeyState,
  latLonToVector,
  slerpLatLon,
  smoothstep,
  vectorToLatLon,
} from "./globe";

const close = (a: number, b: number, d = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(d);

describe("latLonToVector / vectorToLatLon", () => {
  it("puts (0, 0) facing the camera and the poles on the y axis", () => {
    const front = latLonToVector({ lat: 0, lon: 0 });
    close(front.x, 0); close(front.y, 0); close(front.z, 1);
    const east = latLonToVector({ lat: 0, lon: 90 });
    close(east.x, 1); close(east.z, 0);
    const north = latLonToVector({ lat: 90, lon: 0 });
    close(north.y, 1);
  });

  it("scales by radius and round-trips", () => {
    const v = latLonToVector({ lat: 23.13, lon: 113.26 }, 2);
    close(Math.hypot(v.x, v.y, v.z), 2);
    const back = vectorToLatLon(v);
    close(back.lat, 23.13, 1e-9);
    close(back.lon, 113.26, 1e-9);
  });
});

describe("slerpLatLon", () => {
  const a = ORIGIN;
  const b = LANES[0];

  it("returns the endpoints at t = 0 and t = 1", () => {
    const s = slerpLatLon(a, b, 0);
    close(s.lat, a.lat, 1e-9); close(s.lon, a.lon, 1e-9);
    const e = slerpLatLon(a, b, 1);
    close(e.lat, b.lat, 1e-9); close(e.lon, b.lon, 1e-9);
  });

  it("the midpoint is equidistant from both ends", () => {
    const m = latLonToVector(slerpLatLon(a, b, 0.5));
    const va = latLonToVector(a);
    const vb = latLonToVector(b);
    const dot = (p: typeof m, q: typeof m) => p.x * q.x + p.y * q.y + p.z * q.z;
    close(dot(m, va), dot(m, vb), 1e-9);
  });
});

describe("arcPoints", () => {
  const pts = arcPoints(ORIGIN, LANES[1], { segments: 32, radius: 1.5, lift: 0.3 });

  it("has segments + 1 points that start and end on the globe surface", () => {
    expect(pts).toHaveLength(33);
    close(Math.hypot(pts[0].x, pts[0].y, pts[0].z), 1.5, 1e-9);
    close(Math.hypot(pts[32].x, pts[32].y, pts[32].z), 1.5, 1e-9);
  });

  it("lifts off the surface in the middle", () => {
    const mid = pts[16];
    expect(Math.hypot(mid.x, mid.y, mid.z)).toBeGreaterThan(1.5 * 1.2);
  });
});

describe("focusRotation", () => {
  // Rotates a point by Rx(x) * Ry(y), the order three.js applies to Euler "XYZ".
  function rotate(v: { x: number; y: number; z: number }, r: { x: number; y: number }) {
    const cy = Math.cos(r.y), sy = Math.sin(r.y);
    const x1 = v.x * cy + v.z * sy;
    const z1 = -v.x * sy + v.z * cy;
    const cx = Math.cos(r.x), sx = Math.sin(r.x);
    return { x: x1, y: v.y * cx - z1 * sx, z: v.y * sx + z1 * cx };
  }

  it("turns any place to face the camera (+z)", () => {
    for (const p of [ORIGIN, ...LANES]) {
      const out = rotate(latLonToVector(p), focusRotation(p));
      close(out.x, 0, 1e-9); close(out.y, 0, 1e-9); close(out.z, 1, 1e-9);
    }
  });
});

describe("smoothstep", () => {
  it("clamps and eases", () => {
    expect(smoothstep(0.2, 0.8, 0)).toBe(0);
    expect(smoothstep(0.2, 0.8, 1)).toBe(1);
    close(smoothstep(0.2, 0.8, 0.5), 0.5);
  });
});

describe("journeyState", () => {
  const dest = LANES[2];

  it("starts at the factory and ends at the destination", () => {
    const s0 = journeyState(0, dest);
    expect(s0.stage).toBe(0);
    expect(s0.arcT).toBe(0);
    close(s0.focus.lat, ORIGIN.lat, 1e-9);
    close(s0.zoom, 6.4, 1e-6);

    const s1 = journeyState(1, dest);
    expect(s1.stage).toBe(3);
    expect(s1.arcT).toBe(1);
    close(s1.focus.lon, dest.lon, 1e-6);
    close(s1.zoom, 6.4, 1e-6);
  });

  it("zooms out in the middle of the crossing and clamps bad input", () => {
    expect(journeyState(0.525, dest).zoom).toBeGreaterThan(8);
    expect(journeyState(-3, dest).stage).toBe(0);
    expect(journeyState(9, dest).stage).toBe(3);
  });

  it("steps through four stages", () => {
    expect([0.1, 0.3, 0.6, 0.9].map((p) => journeyState(p, dest).stage)).toEqual([0, 1, 2, 3]);
  });
});
