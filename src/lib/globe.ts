export interface LatLon {
  lat: number;
  lon: number;
}
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}
export interface Lane extends LatLon {
  id: string;
  label: string;
  region: string;
  sea: string;
  air: string;
}

export const ORIGIN: LatLon & { label: string } = { label: "Guangzhou", lat: 23.13, lon: 113.26 };

/** Same lanes and indicative transit ranges as the schematic fallback. */
export const LANES: Lane[] = [
  { id: "rotterdam", label: "Rotterdam", region: "Europe", lat: 51.92, lon: 4.48, sea: "30–38 days", air: "5–8 days" },
  { id: "los-angeles", label: "Los Angeles", region: "US West", lat: 33.74, lon: -118.26, sea: "18–25 days", air: "4–7 days" },
  { id: "new-york", label: "New York", region: "US East", lat: 40.67, lon: -74.04, sea: "28–35 days", air: "5–8 days" },
  { id: "jebel-ali", label: "Jebel Ali", region: "Middle East", lat: 25.0, lon: 55.06, sea: "16–22 days", air: "4–6 days" },
  { id: "kathmandu", label: "Kathmandu", region: "Nepal", lat: 27.72, lon: 85.32, sea: "25–35 days", air: "5–9 days" },
  { id: "sydney", label: "Sydney", region: "Australia", lat: -33.87, lon: 151.21, sea: "18–24 days", air: "5–8 days" },
  { id: "london", label: "London", region: "UK", lat: 51.5, lon: 0.0, sea: "30–38 days", air: "5–8 days" },
  { id: "singapore", label: "Singapore", region: "South-East Asia", lat: 1.29, lon: 103.85, sea: "5–8 days", air: "2–4 days" },
  { id: "tokyo", label: "Tokyo", region: "Japan", lat: 35.68, lon: 139.69, sea: "4–7 days", air: "2–4 days" },
  { id: "mumbai", label: "Mumbai", region: "India", lat: 19.08, lon: 72.88, sea: "14–20 days", air: "3–6 days" },
  { id: "istanbul", label: "Istanbul", region: "Turkey", lat: 41.01, lon: 28.98, sea: "28–35 days", air: "5–8 days" },
  { id: "johannesburg", label: "Johannesburg", region: "South Africa", lat: -26.2, lon: 28.05, sea: "25–32 days", air: "5–8 days" },
  { id: "lagos", label: "Lagos", region: "West Africa", lat: 6.52, lon: 3.38, sea: "35–45 days", air: "6–10 days" },
  { id: "toronto", label: "Toronto", region: "Canada", lat: 43.65, lon: -79.38, sea: "30–38 days", air: "5–8 days" },
  { id: "sao-paulo", label: "São Paulo", region: "Brazil", lat: -23.55, lon: -46.63, sea: "35–45 days", air: "6–10 days" },
  { id: "auckland", label: "Auckland", region: "New Zealand", lat: -36.85, lon: 174.76, sea: "20–28 days", air: "5–8 days" },
];

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** lon 0, lat 0 faces +z (toward the camera); +x is east, +y is north. */
export function latLonToVector(p: LatLon, radius = 1): Vec3 {
  const phi = rad(p.lat);
  const lambda = rad(p.lon);
  return {
    x: radius * Math.cos(phi) * Math.sin(lambda),
    y: radius * Math.sin(phi),
    z: radius * Math.cos(phi) * Math.cos(lambda),
  };
}

export function vectorToLatLon(v: Vec3): LatLon {
  const r = Math.hypot(v.x, v.y, v.z);
  return { lat: deg(Math.asin(v.y / r)), lon: deg(Math.atan2(v.x, v.z)) };
}

/** Spherical interpolation along the great circle from a to b. */
export function slerpLatLon(a: LatLon, b: LatLon, t: number): LatLon {
  const va = latLonToVector(a);
  const vb = latLonToVector(b);
  const dot = Math.min(1, Math.max(-1, va.x * vb.x + va.y * vb.y + va.z * vb.z));
  const omega = Math.acos(dot);
  if (omega < 1e-9) return { lat: a.lat, lon: a.lon };
  const s = Math.sin(omega);
  const k1 = Math.sin((1 - t) * omega) / s;
  const k2 = Math.sin(t * omega) / s;
  return vectorToLatLon({
    x: va.x * k1 + vb.x * k2,
    y: va.y * k1 + vb.y * k2,
    z: va.z * k1 + vb.z * k2,
  });
}

/** Points along the great circle, lifted off the surface in the middle. */
export function arcPoints(
  a: LatLon,
  b: LatLon,
  opts: { segments?: number; radius?: number; lift?: number } = {},
): Vec3[] {
  const { segments = 64, radius = 1, lift = 0.25 } = opts;
  const out: Vec3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const r = radius * (1 + lift * Math.sin(Math.PI * t));
    out.push(latLonToVector(slerpLatLon(a, b, t), r));
  }
  return out;
}
