import { describe, expect, it } from "vitest";
import {
  LANES,
  ORIGIN,
  arcPoints,
  latLonToVector,
  slerpLatLon,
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
