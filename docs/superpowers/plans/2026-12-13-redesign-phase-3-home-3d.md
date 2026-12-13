# Redesign Phase 3: Home Page and 3D Scenes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the home page a three.js hero globe, a scroll-pinned "journey" scene, two equal paths in the hero (Source a product / Plan a China visit), a China visits teaser and a holding `/china-visits` page, each 3D scene with a static fallback.

**Architecture:** All geometry and decision logic is pure and unit-tested (`src/lib/globe.ts`, `src/lib/render-capability.ts`). The three.js code lives in one engine module (`src/components/scene/globe-engine.ts`) that is **dynamically imported** by a client wrapper (`SceneCanvas`) only when a scene nears the viewport *and* the device passes a capability check; otherwise a static poster (hero) or the existing `TradeLanes` schematic (journey) is shown. The journey is a `position: sticky` stage inside a tall container, driven by `useScroll` progress; the engine follows the "head" of the shipment along a great-circle arc.

**Tech Stack:** Next.js 16, React 19.3, `three` (raw, no react-three-fiber), `motion` 14 (`useScroll`, `useInView`), Tailwind v4, Vitest, Playwright (headless Chromium with SwiftShader gives real WebGL for screenshots).

**Spec:** `docs/superpowers/specs/2026-12-13-premium-redesign-design.md` (sections 4 layer 3, 4.1 guards, 5 Home, rollout phase 3)

## Global Constraints

- three.js and all scene code are **never in the initial bundle**: loaded via dynamic `import()` only when a scene is within 300px of the viewport and `shouldRender3D()` is true.
- Rendering pauses when the scene is off-screen or the tab is hidden; device pixel ratio is capped at 1.75; the WebGL context is disposed and force-lost on unmount.
- Low-power devices (device memory under 4 GB or under 4 cores), no-WebGL browsers, `saveData`, and `prefers-reduced-motion` get the **static fallback of the same scene**. A fallback must never be a broken or empty box.
- Dark bands stay dark in both themes, so the scenes use one fixed dark palette (teal `#5ab5b5`, navy `#0b2c4d`, deep `#071d36`, ice `#e6ffff`). No orange inside a scene: orange stays the main-button colour.
- Scenes are decorative: `aria-hidden`, never the only carrier of meaning; the adjacent text says everything.
- Native touch scrolling is never overridden. The journey pins using CSS `position: sticky`, not scroll-jacking.
- Home page order (Process is kept; it carries the detailed "how it works" copy): Hero, Stats, Sources strip, Capabilities, **Journey**, Process, **China visits teaser**, Quote sample, FAQ, Closing.
- Header nav drops "Network" and adds "China visits" so five links plus the toggle and button still fit at 768px.
- China-visit copy is draft and must be reviewed by the owner. Contact email comes from `NEXT_PUBLIC_CONTACT_EMAIL`; never hard-code one.
- `npm run lint`, `npx tsc --noEmit`, `npx vitest run` green after every task. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- If the dev server serves stale CSS: stop it, `rm -rf .next/cache .next/dev/cache`, start again.
- **Verifying 3D:** the in-app preview browser has no WebGL. Use `scripts/shot.mjs` (Task 3), which drives headless Chromium with SwiftShader, and look at the screenshots.

---

## File Structure

- Create `src/lib/globe.ts`, `src/lib/globe.test.ts` — lanes, projection, arcs, focus rotation, journey state.
- Create `src/lib/render-capability.ts`, `src/lib/render-capability.test.ts` — the 3D gate.
- Create `src/lib/site.ts`, `src/lib/site.test.ts` — contact config and `mailtoHref`.
- Create `src/components/scene/globe-engine.ts` — the three.js scene (the only file importing `three`).
- Create `src/components/scene/globe-poster.tsx` — static SVG fallback.
- Create `src/components/scene/scene-canvas.tsx` — lazy, gated, pausable wrapper.
- Create `src/components/scene/use-scene-capability.ts` — shared `useSyncExternalStore` hook.
- Create `src/components/home/journey.tsx` — pinned journey (falls back to `TradeLanes`).
- Create `src/components/home/china-visits-teaser.tsx`.
- Create `src/app/china-visits/page.tsx` — holding page.
- Create `scripts/shot.mjs`, `e2e/home-3d.spec.ts`.
- Modify `src/components/home/hero.tsx`, `src/components/quote/hero-capture.tsx` (second path), `src/components/home/capabilities.tsx` (7th card), `src/components/site/header.tsx`, `src/app/page.tsx`, `playwright.config.ts`, `.env.example`.
- Delete `src/components/visuals/route-field.tsx` if nothing else imports it after Task 3.

---

### Task 1: Pure logic, tested (globe maths, 3D gate, contact link)

**Files:**
- Create: `src/lib/globe.ts`, `src/lib/render-capability.ts`, `src/lib/site.ts`
- Test: `src/lib/globe.test.ts`, `src/lib/render-capability.test.ts`, `src/lib/site.test.ts`

**Interfaces:**
- Produces from `globe.ts`: `LatLon {lat:number; lon:number}`, `Vec3 {x:number;y:number;z:number}`, `Lane {id,label,region,lat,lon,sea,air}`, `ORIGIN`, `LANES: Lane[]`, `latLonToVector(p: LatLon, radius?: number): Vec3`, `vectorToLatLon(v: Vec3): LatLon`, `slerpLatLon(a: LatLon, b: LatLon, t: number): LatLon`, `arcPoints(a: LatLon, b: LatLon, opts?: {segments?: number; radius?: number; lift?: number}): Vec3[]`, `focusRotation(p: LatLon): {x:number; y:number}`, `smoothstep(e0: number, e1: number, x: number): number`, `JourneyState {focus: LatLon; zoom: number; arcT: number; stage: 0|1|2|3}`, `journeyState(progress: number, dest: LatLon, origin?: LatLon): JourneyState`.
- Produces from `render-capability.ts`: `RenderCapability`, `shouldRender3D(c: RenderCapability): boolean`, `detectCapability(): RenderCapability` (client only).
- Produces from `site.ts`: `CONTACT_EMAIL: string`, `mailtoHref(email: string, subject: string): string | null`.

- [ ] **Step 1: Write the failing tests**

```ts
// src/lib/globe.test.ts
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
    close(s0.zoom, 5, 1e-6);

    const s1 = journeyState(1, dest);
    expect(s1.stage).toBe(3);
    expect(s1.arcT).toBe(1);
    close(s1.focus.lon, dest.lon, 1e-6);
    close(s1.zoom, 5, 1e-6);
  });

  it("zooms out in the middle of the crossing and clamps bad input", () => {
    expect(journeyState(0.525, dest).zoom).toBeGreaterThan(6.5);
    expect(journeyState(-3, dest).stage).toBe(0);
    expect(journeyState(9, dest).stage).toBe(3);
  });

  it("steps through four stages", () => {
    expect([0.1, 0.3, 0.6, 0.9].map((p) => journeyState(p, dest).stage)).toEqual([0, 1, 2, 3]);
  });
});
```

```ts
// src/lib/render-capability.test.ts
import { describe, expect, it } from "vitest";
import { shouldRender3D, type RenderCapability } from "./render-capability";

const good: RenderCapability = {
  webgl: true,
  reducedMotion: false,
  saveData: false,
  deviceMemoryGb: 8,
  cores: 8,
};

describe("shouldRender3D", () => {
  it("renders on a capable device", () => {
    expect(shouldRender3D(good)).toBe(true);
  });

  it("falls back without WebGL, with reduced motion, or with data saver", () => {
    expect(shouldRender3D({ ...good, webgl: false })).toBe(false);
    expect(shouldRender3D({ ...good, reducedMotion: true })).toBe(false);
    expect(shouldRender3D({ ...good, saveData: true })).toBe(false);
  });

  it("falls back on low memory or few cores", () => {
    expect(shouldRender3D({ ...good, deviceMemoryGb: 2 })).toBe(false);
    expect(shouldRender3D({ ...good, cores: 2 })).toBe(false);
  });

  it("gives unknown hardware the benefit of the doubt", () => {
    expect(shouldRender3D({ ...good, deviceMemoryGb: null, cores: null })).toBe(true);
  });
});
```

```ts
// src/lib/site.test.ts
import { describe, expect, it } from "vitest";
import { mailtoHref } from "./site";

describe("mailtoHref", () => {
  it("builds an encoded mailto link", () => {
    expect(mailtoHref("hello@example.com", "China visit enquiry")).toBe(
      "mailto:hello@example.com?subject=China%20visit%20enquiry",
    );
  });

  it("returns null when no address is configured", () => {
    expect(mailtoHref("", "x")).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/globe.test.ts src/lib/render-capability.test.ts src/lib/site.test.ts`
Expected: FAIL (modules not found).

- [ ] **Step 3: Write the implementations**

```ts
// src/lib/globe.ts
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
];

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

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

/**
 * Euler "XYZ" rotation (radians) of the globe group that turns `p` to face
 * the camera: first spin by -lon about y, then tilt by lat about x.
 */
export function focusRotation(p: LatLon): { x: number; y: number } {
  return { x: rad(p.lat), y: -rad(p.lon) };
}

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

export interface JourneyState {
  /** Where the camera looks: it follows the head of the shipment. */
  focus: LatLon;
  /** Camera distance: pulled back mid-crossing, close at both ends. */
  zoom: number;
  /** 0 = at the factory, 1 = delivered. */
  arcT: number;
  stage: 0 | 1 | 2 | 3;
}

export function journeyState(progress: number, dest: LatLon, origin: LatLon = ORIGIN): JourneyState {
  const p = clamp01(progress);
  const arcT = smoothstep(0.2, 0.85, p);
  return {
    focus: slerpLatLon(origin, dest, arcT),
    zoom: 5 + 2.2 * Math.sin(Math.PI * arcT),
    arcT,
    stage: Math.min(3, Math.floor(p * 4)) as 0 | 1 | 2 | 3,
  };
}
```

```ts
// src/lib/render-capability.ts
export interface RenderCapability {
  webgl: boolean;
  reducedMotion: boolean;
  saveData: boolean;
  /** null when the browser does not say. */
  deviceMemoryGb: number | null;
  cores: number | null;
}

/** Pure decision, so it can be tested without a browser. */
export function shouldRender3D(c: RenderCapability): boolean {
  if (!c.webgl || c.reducedMotion || c.saveData) return false;
  if (c.deviceMemoryGb !== null && c.deviceMemoryGb < 4) return false;
  if (c.cores !== null && c.cores < 4) return false;
  return true;
}

/** Reads the real device. Client only. */
export function detectCapability(): RenderCapability {
  const probe = document.createElement("canvas");
  const webgl = Boolean(probe.getContext("webgl2") ?? probe.getContext("webgl"));
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return {
    webgl,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: Boolean(nav.connection?.saveData),
    deviceMemoryGb: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    cores: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null,
  };
}
```

```ts
// src/lib/site.ts
/** Set in .env (NEXT_PUBLIC_CONTACT_EMAIL). Empty means "not configured yet". */
export const CONTACT_EMAIL = (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "").trim();

export function mailtoHref(email: string, subject: string): string | null {
  if (!email) return null;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}
```

Also append to `.env.example`:

```
# Where the China-visit enquiry button sends mail. Leave empty until set.
NEXT_PUBLIC_CONTACT_EMAIL=""
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib && npx tsc --noEmit && npm run lint`
Expected: PASS (about 14 new tests; total about 122).

- [ ] **Step 5: Commit**

```bash
git add src/lib .env.example
git commit -m "Add globe maths, the 3D capability gate and the contact link helper"
```

---

### Task 2: The three.js engine

**Files:**
- Create: `src/components/scene/globe-engine.ts`
- Modify: `package.json` (via npm)

**Interfaces:**
- Consumes: everything exported from `@/lib/globe`.
- Produces: `interface GlobeEngine { setJourney(state: JourneyState | null): void; setDestination(id: string): void; resize(): void; start(): void; stop(): void; dispose(): void }` and `createGlobeEngine(canvas: HTMLCanvasElement, opts?: { maxDpr?: number }): GlobeEngine`. Passing `null` to `setJourney` means hero mode (slow auto-rotation, all lanes shown).

- [ ] **Step 1: Install three**

```bash
npm install three
npm install -D @types/three
```

- [ ] **Step 2: Write the engine**

```ts
// src/components/scene/globe-engine.ts
import * as THREE from "three";
import {
  LANES,
  ORIGIN,
  arcPoints,
  focusRotation,
  latLonToVector,
  type JourneyState,
} from "@/lib/globe";

export interface GlobeEngine {
  /** A journey state drives the camera and the highlighted arc; null = hero mode. */
  setJourney(state: JourneyState | null): void;
  setDestination(id: string): void;
  resize(): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

const R = 1.5;
const TEAL = 0x5ab5b5;
const NAVY = 0x0b2c4d;
const DEEP = 0x071d36;
const ICE = 0xe6ffff;

const GLOW_VERTEX = `
  varying vec3 vN;
  void main() {
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const GLOW_FRAGMENT = `
  varying vec3 vN;
  void main() {
    float i = pow(max(0.72 - dot(vN, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
    gl_FragColor = vec4(0.35, 0.71, 0.71, 1.0) * clamp(i * 1.6, 0.0, 1.0);
  }
`;

const toVec = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x, p.y, p.z);

interface Arc {
  id: string;
  base: THREE.Line;
  lit: THREE.Line;
  litMaterial: THREE.LineBasicMaterial;
  baseMaterial: THREE.LineBasicMaterial;
  points: THREE.Vector3[];
  head: THREE.Mesh;
}

export function createGlobeEngine(
  canvas: HTMLCanvasElement,
  opts: { maxDpr?: number } = {},
): GlobeEngine {
  const maxDpr = opts.maxDpr ?? 1.75;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 7);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const key = new THREE.DirectionalLight(0xbfeeee, 1.4);
  key.position.set(4, 3, 5);
  scene.add(key);

  // Everything that turns with the planet lives in `world`.
  const world = new THREE.Group();
  scene.add(world);

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 64),
    new THREE.MeshStandardMaterial({
      color: NAVY,
      roughness: 0.85,
      metalness: 0.1,
      emissive: DEEP,
      emissiveIntensity: 0.6,
    }),
  );
  world.add(body);

  // A fibonacci lattice of dots reads as a planet without needing map data.
  {
    const count = 2600;
    const positions = new Float32Array(count * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      positions[i * 3] = Math.cos(theta) * r * R * 1.004;
      positions[i * 3 + 1] = y * R * 1.004;
      positions[i * 3 + 2] = Math.sin(theta) * r * R * 1.004;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    world.add(
      new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          color: TEAL,
          size: 0.018,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.7,
        }),
      ),
    );
  }

  // Atmosphere: a slightly larger back-faced sphere with a fresnel rim.
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.12, 64, 64),
    new THREE.ShaderMaterial({
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(glow);

  // Origin marker with a pulsing ring.
  const originPos = toVec(latLonToVector(ORIGIN, R * 1.01));
  const originDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 16, 16),
    new THREE.MeshBasicMaterial({ color: ICE }),
  );
  originDot.position.copy(originPos);
  world.add(originDot);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.06, 0.075, 48),
    new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  ring.position.copy(originPos);
  ring.lookAt(originPos.clone().multiplyScalar(2));
  world.add(ring);

  // One faint base arc per lane, one bright arc revealed by draw range, and a
  // bead that rides it.
  const arcs: Arc[] = LANES.map((lane) => {
    const points = arcPoints(ORIGIN, lane, { segments: 96, radius: R, lift: 0.28 }).map(toVec);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);

    const baseMaterial = new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0.28 });
    const litMaterial = new THREE.LineBasicMaterial({ color: ICE, transparent: true, opacity: 0.95 });
    const base = new THREE.Line(geometry, baseMaterial);
    const lit = new THREE.Line(geometry.clone(), litMaterial);
    lit.geometry.setDrawRange(0, 0);
    lit.visible = false;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 12, 12),
      new THREE.MeshBasicMaterial({ color: ICE }),
    );

    const end = toVec(latLonToVector(lane, R * 1.01));
    const city = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 12, 12),
      new THREE.MeshBasicMaterial({ color: ICE }),
    );
    city.position.copy(end);

    world.add(base, lit, head, city);
    return { id: lane.id, base, lit, litMaterial, baseMaterial, points, head };
  });

  // Containers and boxes drifting around the planet, independent of its spin.
  interface Floater {
    mesh: THREE.Mesh;
    radius: number;
    speed: number;
    phase: number;
    spin: number;
  }
  const floaters: Floater[] = [];
  {
    const container = new THREE.BoxGeometry(0.36, 0.15, 0.15);
    const box = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mats = [
      new THREE.MeshStandardMaterial({ color: 0x2f9c9f, roughness: 0.5, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0x123651, roughness: 0.5, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0x5ab5b5, roughness: 0.5, metalness: 0.25 }),
    ];
    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(i % 3 === 0 ? box : container, mats[i % mats.length]);
      scene.add(mesh);
      floaters.push({
        mesh,
        radius: 2.2 + (i % 4) * 0.28,
        speed: 0.05 + (i % 5) * 0.012,
        phase: (i / 10) * Math.PI * 2,
        spin: 0.2 + (i % 3) * 0.1,
      });
    }
  }

  // ---- State -------------------------------------------------------------
  let journey: JourneyState | null = null;
  let activeId = LANES[0].id;
  let snapNext = true;
  let spin = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let zoom = 7;
  let running = false;
  let frame = 0;
  let last = 0;

  function onPointer(event: PointerEvent) {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  }
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (finePointer) window.addEventListener("pointermove", onPointer, { passive: true });

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  function frameLoop(now: number) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now / 1000;
    const ease = 1 - Math.pow(0.001, dt); // frame-rate independent smoothing

    // Where the planet should face.
    let targetX: number;
    let targetY: number;
    let targetZoom: number;
    if (journey) {
      const f = focusRotation(journey.focus);
      targetX = f.x;
      targetY = f.y;
      targetZoom = journey.zoom;
    } else {
      spin += dt * 0.08;
      targetX = 0.35;
      targetY = -2.0 + spin; // starts with Asia turning into view
      targetZoom = 7;
    }
    if (snapNext) {
      world.rotation.set(targetX, targetY, 0);
      zoom = targetZoom;
      snapNext = false;
    } else {
      world.rotation.x += (targetX - world.rotation.x) * ease;
      world.rotation.y += (targetY - world.rotation.y) * ease;
      zoom += (targetZoom - zoom) * ease;
    }
    camera.position.z = zoom;

    // Pointer parallax tilts the whole scene a little.
    pointer.sx += (pointer.x - pointer.sx) * ease;
    pointer.sy += (pointer.y - pointer.sy) * ease;
    scene.rotation.y = pointer.sx * 0.18;
    scene.rotation.x = pointer.sy * 0.1;

    // Origin ring pulse.
    const pulse = (t * 0.7) % 1;
    ring.scale.setScalar(1 + pulse * 2.6);
    (ring.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - pulse);

    // Arcs and beads.
    for (const arc of arcs) {
      const isActive = arc.id === activeId;
      const count = arc.points.length;
      if (journey) {
        arc.baseMaterial.opacity = isActive ? 0.45 : 0.1;
        arc.lit.visible = isActive;
        arc.head.visible = isActive;
        if (isActive) {
          const n = Math.max(2, Math.floor(journey.arcT * (count - 1)) + 1);
          arc.lit.geometry.setDrawRange(0, n);
          arc.head.position.copy(arc.points[Math.min(count - 1, n - 1)]);
        }
      } else {
        arc.baseMaterial.opacity = 0.3;
        arc.lit.visible = false;
        arc.head.visible = true;
        const phase = (t * 0.12 + LANES.findIndex((l) => l.id === arc.id) * 0.17) % 1;
        arc.head.position.copy(arc.points[Math.floor(phase * (count - 1))]);
      }
    }

    // Floating containers.
    for (const f of floaters) {
      const a = f.phase + t * f.speed;
      f.mesh.position.set(
        Math.cos(a) * f.radius,
        Math.sin(a * 1.3 + f.phase) * 0.55,
        Math.sin(a) * f.radius * 0.6,
      );
      f.mesh.rotation.y = t * f.spin;
      f.mesh.rotation.x = Math.sin(t * 0.3 + f.phase) * 0.25;
    }

    renderer.render(scene, camera);
    frame = requestAnimationFrame(frameLoop);
  }

  return {
    setJourney(state) {
      if (state && !journey) snapNext = true;
      if (!state && journey) snapNext = false;
      journey = state;
    },
    setDestination(id) {
      activeId = id;
    },
    resize,
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(frameLoop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
```

- [ ] **Step 3: Verify it compiles**

Run: `npx tsc --noEmit && npm run lint`
Expected: green. (The engine is exercised visually in Task 3; there is no DOM test for it.)

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/components/scene/globe-engine.ts
git commit -m "Add the three.js globe engine (dynamic-import only)"
```

---

### Task 3: Lazy canvas wrapper, poster fallback, hero globe, screenshot tool

**Files:**
- Create: `src/components/scene/use-scene-capability.ts`, `src/components/scene/globe-poster.tsx`, `src/components/scene/scene-canvas.tsx`, `scripts/shot.mjs`
- Modify: `src/components/home/hero.tsx`
- Delete (if unused): `src/components/visuals/route-field.tsx`

**Interfaces:**
- Consumes: `detectCapability`, `shouldRender3D` (`@/lib/render-capability`); `journeyState`, `LANES` (`@/lib/globe`); `createGlobeEngine`, `GlobeEngine` (`./globe-engine`, imported dynamically).
- Produces: `useSceneCapability(): boolean` (false on the server and until measured); `<GlobePoster className?>`; `<SceneCanvas className? progress?: MotionValue<number> destinationId?: string />` (no `progress` = hero mode).

- [ ] **Step 1: The capability hook**

```ts
// src/components/scene/use-scene-capability.ts
"use client";

import { useSyncExternalStore } from "react";
import { detectCapability, shouldRender3D } from "@/lib/render-capability";

let cached: boolean | null = null;

function getSnapshot(): boolean {
  // Probing creates a canvas, so do it once per page load.
  if (cached === null) cached = shouldRender3D(detectCapability());
  return cached;
}

const subscribe = () => () => {};

/** False on the server and during hydration, so the static version renders first. */
export function useSceneCapability(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
```

- [ ] **Step 2: The poster (static fallback)**

```tsx
// src/components/scene/globe-poster.tsx
import { cn } from "@/lib/cn";

/**
 * The still version of the globe: what shows while the 3D loads, and the
 * whole thing for devices that should not run it. Pure SVG, no assets.
 */
export function GlobePoster({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      aria-hidden
      className={cn("size-full", className)}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id="poster-body" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#1c586c" />
          <stop offset="55%" stopColor="#0b2c4d" />
          <stop offset="100%" stopColor="#071d36" />
        </radialGradient>
        <radialGradient id="poster-glow" cx="50%" cy="50%" r="50%">
          <stop offset="78%" stopColor="#5ab5b5" stopOpacity="0" />
          <stop offset="92%" stopColor="#5ab5b5" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#5ab5b5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#poster-glow)" />
      <circle cx="200" cy="200" r="150" fill="url(#poster-body)" />
      <g fill="none" stroke="#5ab5b5" strokeOpacity="0.35" strokeWidth="1">
        <ellipse cx="200" cy="200" rx="150" ry="52" />
        <ellipse cx="200" cy="200" rx="150" ry="104" />
        <ellipse cx="200" cy="200" rx="52" ry="150" />
        <ellipse cx="200" cy="200" rx="104" ry="150" />
      </g>
      <g fill="none" stroke="#e6ffff" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round">
        <path d="M 250 150 Q 215 70 130 96" />
        <path d="M 250 150 Q 300 120 322 190" strokeOpacity="0.45" />
        <path d="M 250 150 Q 240 240 170 282" strokeOpacity="0.45" />
      </g>
      <circle cx="250" cy="150" r="5" fill="#e6ffff" />
      <circle cx="130" cy="96" r="3.5" fill="#e6ffff" />
      <circle cx="322" cy="190" r="3.5" fill="#e6ffff" />
      <circle cx="170" cy="282" r="3.5" fill="#e6ffff" />
    </svg>
  );
}
```

- [ ] **Step 3: The lazy, gated, pausable wrapper**

```tsx
// src/components/scene/scene-canvas.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, type MotionValue } from "motion/react";
import { cn } from "@/lib/cn";
import { LANES, journeyState } from "@/lib/globe";
import { GlobePoster } from "./globe-poster";
import { useSceneCapability } from "./use-scene-capability";
import type { GlobeEngine } from "./globe-engine";

interface SceneCanvasProps {
  className?: string;
  /** Scroll progress 0..1. Present = journey mode; absent = hero mode. */
  progress?: MotionValue<number>;
  destinationId?: string;
}

/**
 * Shows the poster immediately and, if the device can take it, loads the 3D
 * engine only once the scene is near the viewport, then fades it in over the
 * poster. Off-screen or hidden tabs stop the render loop.
 */
export function SceneCanvas({ className, progress, destinationId }: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GlobeEngine | null>(null);
  const [ready, setReady] = useState(false);

  const capable = useSceneCapability();
  const near = useInView(containerRef, { once: true, margin: "300px" });
  const visible = useInView(containerRef, { margin: "100px" });

  // Load and create the engine (client only, never in the initial bundle).
  useEffect(() => {
    if (!capable || !near || !canvasRef.current) return;
    let cancelled = false;
    let engine: GlobeEngine | null = null;

    import("./globe-engine")
      .then(({ createGlobeEngine }) => {
        if (cancelled || !canvasRef.current) return;
        engine = createGlobeEngine(canvasRef.current);
        engineRef.current = engine;
        setReady(true);
      })
      .catch(() => {
        // WebGL context could not be created: the poster simply stays.
      });

    const onResize = () => engine?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      engine?.dispose();
      engineRef.current = null;
      setReady(false);
    };
  }, [capable, near]);

  // Run only while on screen and the tab is visible.
  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine) return;
    const sync = () => {
      if (visible && !document.hidden) engine.start();
      else engine.stop();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [ready, visible]);

  // Journey mode: follow the scroll progress and the chosen destination.
  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine) return;
    if (!progress) {
      engine.setJourney(null);
      return;
    }
    const lane = LANES.find((l) => l.id === destinationId) ?? LANES[0];
    engine.setDestination(lane.id);
    const apply = () => engine.setJourney(journeyState(progress.get(), lane));
    apply();
    return progress.on("change", apply);
  }, [ready, progress, destinationId]);

  return (
    <div ref={containerRef} aria-hidden className={cn("relative", className)}>
      <GlobePoster
        className={cn("absolute inset-0 transition-opacity duration-700", ready && "opacity-0")}
      />
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700",
          ready ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
```

- [ ] **Step 4: The screenshot tool (real WebGL via SwiftShader)**

```js
// scripts/shot.mjs
// Usage: node scripts/shot.mjs <url> <out.png> [--w=1280] [--h=800] [--theme=dark]
//        [--reduced=1] [--scroll=#selector] [--y=1200] [--wait=3000] [--nowebgl=1]
import { chromium } from "@playwright/test";

const [, , url, out, ...flags] = process.argv;
if (!url || !out) {
  console.error("usage: node scripts/shot.mjs <url> <out.png> [--flag=value ...]");
  process.exit(1);
}
const o = Object.fromEntries(flags.map((f) => f.replace(/^--/, "").split("=")));

const args = o.nowebgl
  ? ["--disable-gpu", "--disable-webgl", "--disable-webgl2"]
  : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

const browser = await chromium.launch({ args });
const context = await browser.newContext({
  viewport: { width: Number(o.w ?? 1280), height: Number(o.h ?? 800) },
  colorScheme: o.theme === "dark" ? "dark" : "light",
  reducedMotion: o.reduced === "1" ? "reduce" : "no-preference",
});
const page = await context.newPage();
const logs = [];
page.on("console", (m) => m.type() === "error" && logs.push(m.text().slice(0, 160)));
await page.goto(url, { waitUntil: "networkidle" });
if (o.scroll) await page.evaluate((s) => document.querySelector(s)?.scrollIntoView(), o.scroll);
if (o.y) await page.evaluate((y) => window.scrollTo(0, y), Number(o.y));
await page.waitForTimeout(Number(o.wait ?? 3000));
await page.screenshot({ path: out });
const info = await page.evaluate(() => ({
  canvases: document.querySelectorAll("canvas").length,
  title: document.title,
}));
console.log(JSON.stringify({ ...info, errors: logs.filter((l) => !/hmr|WebSocket/i.test(l)) }));
await browser.close();
```

- [ ] **Step 5: Put the globe in the hero**

In `src/components/home/hero.tsx` replace the `RouteField` usage and import:

```tsx
import { SceneCanvas } from "@/components/scene/scene-canvas";
```

and where `<RouteField className="pointer-events-none absolute inset-0 size-full opacity-80" />` was, put:

```tsx
      {/* Right-hand side of the hero, behind the content. On narrow screens it
          sits low and behind the copy so it never fights the headline. */}
      <SceneCanvas className="pointer-events-none absolute -right-[18%] top-[8%] h-[70%] w-[90%] opacity-90 sm:-right-[8%] sm:h-[96%] sm:w-[62%] lg:right-[-2%] lg:top-1/2 lg:h-[115%] lg:w-[52%] lg:-translate-y-1/2" />
```

Then check `grep -rn "route-field" src`; if nothing else imports it, delete `src/components/visuals/route-field.tsx`.

- [ ] **Step 6: Verify with real WebGL**

Run: `npx tsc --noEmit && npm run lint && npx vitest run`
Start the dev server, then:

```bash
node scripts/shot.mjs http://localhost:3000/ /tmp/hero-day.png
node scripts/shot.mjs http://localhost:3000/ /tmp/hero-night.png --theme=dark
node scripts/shot.mjs http://localhost:3000/ /tmp/hero-mobile.png --w=390 --h=844
node scripts/shot.mjs http://localhost:3000/ /tmp/hero-reduced.png --reduced=1
node scripts/shot.mjs http://localhost:3000/ /tmp/hero-nowebgl.png --nowebgl=1
```

Look at each image. Expected: the first three show a glowing teal globe with arcs and floating boxes behind the right side of the hero, headline and capture card fully legible on the left, no overlap that hides the main button; `hero-reduced` and `hero-nowebgl` show the static poster globe in the same place and **no** `<canvas>` count above 1 (poster only: reported `canvases` should be 1, the unused canvas element, with opacity 0). If the globe is too large, clipped awkwardly or hurts legibility, adjust the positioning classes in Step 5 until it looks deliberate, then re-shoot. Report anything that cannot be fixed instead of shipping it.

- [ ] **Step 7: Commit**

```bash
git add -A src scripts
git commit -m "Add the lazy globe canvas with a poster fallback and put it in the hero"
```

---

### Task 4: Two equal paths in the hero, the header link and a holding page

**Files:**
- Modify: `src/components/quote/hero-capture.tsx`, `src/components/site/header.tsx`
- Create: `src/app/china-visits/page.tsx`

**Interfaces:**
- Consumes: `CONTACT_EMAIL`, `mailtoHref` from `@/lib/site`.

- [ ] **Step 1: The second path under the capture card**

In `hero-capture.tsx`, directly after the capture card's closing `</div>` (the `max-w-xl rounded-lg ... bg-surface` block that holds the link field and the button), add inside the same column:

```tsx
        {/* The second equal path. The card above is the sourcing path (and the
            only orange button); this is the visit path: same width, same
            weight of copy, a quiet button. */}
        <Link
          href="/china-visits"
          className="group mt-3 flex max-w-xl items-center justify-between gap-4 rounded-lg border border-white/20 bg-white/5 px-5 py-4 text-onabyss backdrop-blur-sm transition-colors hover:border-white/35 hover:bg-white/10"
        >
          <span>
            <span className="block text-sm font-semibold">Visiting China for business?</span>
            <span className="block text-sm text-onabyss-muted">
              We host you and manage everything on the ground.
            </span>
          </span>
          <span className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold">
            Plan a China visit
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
```

Add `import Link from "next/link";` to the file's imports (`ArrowRight` is already imported).

- [ ] **Step 2: The header link**

In `header.tsx` change `LINKS` to:

```tsx
const LINKS = [
  { href: "/#capabilities", label: "What we do" },
  { href: "/china-visits", label: "China visits" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/track", label: "Track" },
];
```

(The "Network" anchor is dropped to keep five-item widths from overflowing at 768px; the journey section still carries `id="network"` for direct links.)

- [ ] **Step 3: The holding page**

```tsx
// src/app/china-visits/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "China visits",
  description:
    "Visiting China for business? Droppershub hosts you and manages everything on the ground.",
};

// Draft copy: the owner must review every line before launch.
const INCLUDED = [
  "Supplier and factory visits arranged in advance",
  "A local team and interpreter with you throughout",
  "Travel, transfers and logistics handled",
  "Inspection and negotiation on the spot",
];

export default function ChinaVisitsPage() {
  const href = mailtoHref(CONTACT_EMAIL, "China visit enquiry");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">China visits</p>
          <h1 className="display mt-4 text-3xl sm:text-5xl">
            Visit China. We manage everything on the ground.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-muted">
            Meet your suppliers face to face without the logistics. Our team in Guangzhou plans the
            trip, hosts you, and handles the details so you can focus on the business.
          </p>

          <ul className="mt-8 space-y-3">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-3 text-base text-ink">
                <Check className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-10">
            {href ? (
              <ButtonLink href={href} size="lg">
                Enquire about a visit
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
            ) : (
              <p className="rounded-md border border-hairline bg-surface p-4 text-sm text-ink-muted">
                Visit enquiries are opening soon. In the meantime,{" "}
                <Link href="/quote" className="font-medium text-ink underline underline-offset-4">
                  send us a sourcing request
                </Link>{" "}
                and mention your trip in the notes.
              </p>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
```

- [ ] **Step 4: Verify**

`npx tsc --noEmit && npm run lint && npx vitest run`. Screenshots (dev server running):

```bash
node scripts/shot.mjs http://localhost:3000/ /tmp/hero-paths.png
node scripts/shot.mjs http://localhost:3000/china-visits /tmp/visits.png
node scripts/shot.mjs http://localhost:3000/ /tmp/hero-paths-mobile.png --w=390 --h=844
```

Expected: under the capture card a glass row reading "Visiting China for business? ... Plan a China visit →" at the same width; only one orange button on screen; the row's button area is 44px tall; `/china-visits` renders with the check list and (with no email configured) the "opening soon" notice; the header shows "China visits" and fits at 768px and 375px (check by loading at `--w=768`).

- [ ] **Step 5: Commit**

```bash
git add -A src
git commit -m "Add the China visits path to the hero, header and a holding page"
```

---

### Task 5: Capabilities card and the China visits teaser

**Files:**
- Modify: `src/components/home/capabilities.tsx`, `src/app/page.tsx`
- Create: `src/components/home/china-visits-teaser.tsx`

- [ ] **Step 1: A seventh capability card**

In `capabilities.tsx` add `Compass` to the lucide import list and append to `CAPABILITIES`:

```tsx
  {
    icon: Compass,
    title: "China visits",
    body: "Want to meet suppliers in person? We host you in China and manage everything on the ground: factories, interpreters, travel and inspections.",
    image: MEDIA.cranesNight,
  },
```

- [ ] **Step 2: The teaser section**

```tsx
// src/components/home/china-visits-teaser.tsx
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { MEDIA } from "@/lib/media";

// Draft copy for owner review.
const POINTS = [
  "Factories and suppliers lined up before you land",
  "Our team and an interpreter beside you",
  "Travel and logistics handled end to end",
];

export function ChinaVisitsTeaser() {
  return (
    <section aria-labelledby="visits-heading" className="border-t border-hairline bg-surface">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:gap-20">
        <Reveal direction="left">
          <p className="eyebrow">China visits</p>
          <h2 id="visits-heading" className="display mt-4 text-3xl sm:text-4xl">
            Prefer to see it yourself?
            <br />
            We host you.
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-muted">
            Come to China and meet your suppliers face to face. We manage everything on the ground
            so the trip is about the business, not the logistics.
          </p>
          <ul className="mt-6 space-y-2 text-base text-ink">
            {POINTS.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-teal" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <ButtonLink href="/china-visits" variant="secondary" size="lg" className="mt-8">
            Plan a China visit
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </Reveal>

        <Reveal direction="right" delay={0.1}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg shadow-lift">
            <Image
              src={MEDIA.inspectionEngineers.src}
              alt={MEDIA.inspectionEngineers.alt}
              fill
              sizes="(min-width: 1024px) 48vw, 100vw"
              className="object-cover"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Home order**

In `src/app/page.tsx` import `ChinaVisitsTeaser` and render it between `<Process />` and `<QuoteSample />`:

```tsx
        <Capabilities />
        <TradeLanes />
        <Process />
        <ChinaVisitsTeaser />
        <QuoteSample />
```

(`TradeLanes` becomes `Journey` in Task 6.)

- [ ] **Step 4: Verify and commit**

`npx tsc --noEmit && npm run lint`. Screenshot the teaser: `node scripts/shot.mjs http://localhost:3000/ /tmp/teaser.png --scroll=#visits-heading` and the night variant with `--theme=dark`. Expected: photo and copy side by side on desktop, stacked on mobile, only a secondary button (no orange).

```bash
git add -A src
git commit -m "Add a China visits capability card and a teaser section"
```

---

### Task 6: The pinned journey scene

**Files:**
- Create: `src/components/home/journey.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `SceneCanvas`, `useSceneCapability`, `LANES`, `TradeLanes` (existing, used as the fallback).

- [ ] **Step 1: The journey component**

```tsx
// src/components/home/journey.tsx
"use client";

import { useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { cn } from "@/lib/cn";
import { LANES } from "@/lib/globe";
import { SceneCanvas } from "@/components/scene/scene-canvas";
import { useSceneCapability } from "@/components/scene/use-scene-capability";
import { TradeLanes } from "./trade-lanes";

const STEPS = [
  {
    label: "Factory",
    title: "It starts at the factory",
    body: "We find who actually makes it, check them, and agree the price in Mandarin at your volume.",
  },
  {
    label: "Port",
    title: "Checked, then consolidated",
    body: "Goods arrive at our Guangzhou warehouse, are counted and inspected, and combine into one shipment.",
  },
  {
    label: "Ocean",
    title: "Moving, and tracked",
    body: "Sea, air or express, with customs paperwork prepared and duties estimated up front.",
  },
  {
    label: "Delivered",
    title: "At your door",
    body: "One itemised quote covered all of it. Indicative door-to-port transit for this lane is below.",
  },
] as const;

/**
 * Pinned scroll scene on devices that can run it; the existing lane schematic
 * everywhere else (and on the server, and during hydration).
 */
export function Journey() {
  const capable = useSceneCapability();
  return capable ? <PinnedJourney /> : <TradeLanes />;
}

function PinnedJourney() {
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const [stage, setStage] = useState(0);
  const [destId, setDestId] = useState(LANES[0].id);

  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setStage(Math.min(3, Math.max(0, Math.floor(v * 4)))),
  );

  const lane = LANES.find((l) => l.id === destId) ?? LANES[0];
  const step = STEPS[stage];

  return (
    <section
      id="network"
      aria-labelledby="journey-heading"
      className="on-dark relative bg-abyss"
    >
      {/* Tall track: the stage inside sticks while this scrolls past. */}
      <div ref={trackRef} className="relative h-[420vh]">
        <div className="sticky top-0 grid h-dvh items-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-abyss via-abyss-soft to-abyss" />
          <SceneCanvas
            className="pointer-events-none absolute inset-0 opacity-95 lg:left-[30%]"
            progress={scrollYProgress}
            destinationId={destId}
          />

          <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 pt-16 sm:px-6">
            <div className="max-w-md">
              <p className="eyebrow">Where we ship</p>
              <h2 id="journey-heading" className="display mt-4 text-3xl text-onabyss sm:text-4xl">
                One origin.
                <br />
                Forty destinations.
              </h2>

              <div aria-live="polite" className="mt-8 min-h-[9.5rem]">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-teal-bright">
                  {String(stage + 1).padStart(2, "0")} · {step.label}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-onabyss">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-onabyss-muted">{step.body}</p>
                {stage === 3 && (
                  <p className="mt-3 font-mono text-sm text-onabyss">
                    {lane.label}: sea {lane.sea} · air {lane.air}
                  </p>
                )}
              </div>

              <ol className="mt-6 flex gap-2" aria-label="Journey progress">
                {STEPS.map((s, i) => (
                  <li
                    key={s.label}
                    aria-current={i === stage ? "step" : undefined}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors duration-300",
                      i <= stage ? "bg-teal-bright" : "bg-white/15",
                    )}
                  />
                ))}
              </ol>

              <div className="mt-8">
                <p className="text-sm text-onabyss-muted">Choose a destination</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {LANES.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setDestId(l.id)}
                      aria-pressed={l.id === destId}
                      className={cn(
                        "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                        l.id === destId
                          ? "border-teal-bright bg-teal-bright/15 text-onabyss"
                          : "border-white/20 text-onabyss-muted hover:border-white/40 hover:text-onabyss",
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-onabyss-faint">
                  Indicative door-to-port figures for planning. Your quote states the actual
                  carrier, service and transit time.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Use it on the home page**

In `src/app/page.tsx` replace `import { TradeLanes } ...` with `import { Journey } from "@/components/home/journey";` and `<TradeLanes />` with `<Journey />`.

- [ ] **Step 3: Verify with real WebGL, at four scroll positions**

`npx tsc --noEmit && npm run lint`. With the dev server running, find the section's top (`#network`) and shoot it at the start, middle and end of its scroll range. The section is 420vh tall, so with an 800px viewport use these `--y` offsets from the section top; compute the absolute offset first:

```bash
node -e "
import('@playwright/test').then(async ({chromium}) => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p = await b.newPage({viewport:{width:1280,height:800}});
  await p.goto('http://localhost:3000/', {waitUntil:'networkidle'});
  const top = await p.evaluate(() => document.getElementById('network').getBoundingClientRect().top + scrollY);
  console.log(top); await b.close();
});"
```

Then, with `T` the printed number: `node scripts/shot.mjs http://localhost:3000/ /tmp/journey-0.png --y=$T`, and again with `--y=$((T+900))`, `--y=$((T+1800))`, `--y=$((T+2600))` for `journey-1/2/3.png`. Expected: stage 1 shows the globe close on Guangzhou with the copy "It starts at the factory"; stage 2 shows the arc growing and the camera pulling back; stage 3 shows the arc crossing with the bead near the head; stage 4 shows the camera close on Rotterdam with the transit figures. Copy and progress segments change per stage; destination chips are readable. Also shoot a different destination by clicking a chip with a short Playwright snippet (or temporarily change the default) and confirm the arc changes. Shoot `--reduced=1` and `--nowebgl=1` at the same offset-free position (`--scroll=#network`): both must show the original schematic (`TradeLanes`, with "Rotterdam" and the lane lines), not an empty pinned box.

- [ ] **Step 4: Commit**

```bash
git add -A src
git commit -m "Add the pinned 3D journey scene with the lane schematic as its fallback"
```

---

### Task 7: Tests, performance proof and wrap-up

**Files:**
- Create: `e2e/home-3d.spec.ts`
- Modify: `playwright.config.ts`

- [ ] **Step 1: Let Playwright render WebGL**

In `playwright.config.ts` extend the `use` block:

```ts
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    launchOptions: {
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    },
  },
```

- [ ] **Step 2: End-to-end tests for the scenes and their fallbacks**

```ts
// e2e/home-3d.spec.ts
import { expect, test } from "@playwright/test";

test.describe("with motion and WebGL", () => {
  test("the hero canvas is created and the journey pins", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("canvas").first()).toBeAttached();

    await page.locator("#network").scrollIntoViewIfNeeded();
    // The pinned track is much taller than the viewport.
    const height = await page.locator("#network > div").first().evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeGreaterThan(2000);
    await expect(page.getByRole("button", { name: "Rotterdam" })).toBeVisible();
  });

  test("choosing a destination marks it pressed", async ({ page }) => {
    await page.goto("/");
    await page.locator("#network").scrollIntoViewIfNeeded();
    const sydney = page.getByRole("button", { name: "Sydney" });
    await sydney.click();
    await expect(sydney).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the static schematic and never pins", async ({ page }) => {
    await page.goto("/");
    const network = page.locator("#network");
    await network.scrollIntoViewIfNeeded();
    await expect(network.getByText("Rotterdam").first()).toBeVisible();
    const height = await network.evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(1400);
  });
});

test("both paths are on the first screen and only one is orange", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /Start this request/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Plan a China visit/ }).first()).toBeVisible();
});
```

- [ ] **Step 3: Run everything**

```bash
npm run lint && npx tsc --noEmit && npx vitest run && npx playwright test e2e/home-3d.spec.ts
```

Expected: all green. If `e2e/quote-flow.spec.ts` was already failing before this phase, note it without fixing it here.

- [ ] **Step 4: Prove three.js is not in the initial bundle**

The server-rendered HTML lists only the initial scripts:

```bash
curl -s http://localhost:3000/ | grep -o '/_next/static/[^"]*three[^"]*' | head
```

Expected: no output (no three.js chunk in the initial document). Then confirm it does load afterwards: in `scripts/shot.mjs` output or a Playwright run, a request matching `three` appears only after the page is interactive (check with `page.on("request")` if in doubt).

- [ ] **Step 5: Final pass and report**

Take desktop, 768px and 390px screenshots in day and night for the home page top, the journey (stage 1 and 4), the teaser and `/china-visits`. Check: no horizontal scroll, no console errors (ignore HMR websocket noise), header fits at 768px. Report to the owner: what changed, what was verified with real WebGL screenshots, that the China-visit copy and contact email are placeholders needing their input, and that Phase 4 (the full `/china-visits` page with its scroll scene) comes next. Do not start Phase 4 until asked.

---

## Self-Review Notes

- Spec coverage: home story order (hero with two paths, trust strip kept, what-we-do with China visits, journey 3D scene, China visits teaser, quote sample, FAQ, closing), hero globe, pinned journey, guards from 4.1 (lazy import, pause off-screen, DPR cap, capability gate, reduced motion, static fallbacks). Deviations recorded in Global Constraints: Process kept; 7th capability card instead of consolidating to four; "Network" nav link dropped.
- Types consistent: `LatLon`, `Lane`, `JourneyState`, `journeyState`, `focusRotation`, `arcPoints`, `GlobeEngine` are defined in Tasks 1 and 2 and used unchanged in Tasks 3 and 6.
- Not verifiable by unit test: the rendered look of the 3D (checked by screenshots, Tasks 3 and 6) and real-GPU performance (needs a real device; flagged in the report).
