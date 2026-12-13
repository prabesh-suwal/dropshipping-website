import * as THREE from "three";
import {
  LANES,
  ORIGIN,
  arcPoints,
  focusRotation,
  latLonToVector,
  vectorToLatLon,
  type JourneyState,
} from "@/lib/globe";
import { isLand } from "@/lib/land-mask";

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
const NAVY = 0x14507a;
const DEEP = 0x0b3a5c;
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
    // Back faces only: bright where they meet the planet, fading to the rim.
    float i = pow(smoothstep(0.25, -0.5, vN.z), 1.6);
    gl_FragColor = vec4(0.35, 0.71, 0.71, 1.0) * i * 0.85;
  }
`;

const toVec = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x, p.y, p.z);

interface Arc {
  id: string;
  lit: THREE.Line;
  litMaterial: THREE.LineBasicMaterial;
  baseMaterial: THREE.LineBasicMaterial;
  points: THREE.Vector3[];
  head: THREE.Mesh;
}

export function createGlobeEngine(
  canvas: HTMLCanvasElement,
  opts: { maxDpr?: number; shiftX?: number } = {},
): GlobeEngine {
  const maxDpr = opts.maxDpr ?? 1.75;
  // Fraction of the visible width to push the planet right, to clear copy on its left.
  const shiftX = opts.shiftX ?? 0;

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
      emissiveIntensity: 0.9,
    }),
  );
  world.add(body);

  // A fibonacci lattice of dots covers the planet evenly; the land mask decides
  // which dots are continents (bright) and which are ocean (faint).
  {
    const count = 22000;
    const land: number[] = [];
    const ocean: number[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const { lat, lon } = vectorToLatLon({ x, y, z });
      const onLand = isLand(lat, lon);
      // Ocean needs far fewer dots than land to read as a quiet backdrop.
      if (!onLand && i % 3 !== 0) continue;
      (onLand ? land : ocean).push(x * R * 1.004, y * R * 1.004, z * R * 1.004);
    }
    const dots = (positions: number[], color: number, size: number, opacity: number) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      return new THREE.Points(
        geo,
        new THREE.PointsMaterial({ color, size, sizeAttenuation: true, transparent: true, opacity }),
      );
    };
    world.add(dots(ocean, TEAL, 0.012, 0.3));
    world.add(dots(land, 0x9ce6e6, 0.021, 1));
  }

  // Atmosphere: a slightly larger back-faced sphere with a fresnel rim.
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.17, 64, 64),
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

    const baseMaterial = new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0.5 });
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
    return { id: lane.id, lit, litMaterial, baseMaterial, points, head };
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
    const container = new THREE.BoxGeometry(0.22, 0.09, 0.09);
    const box = new THREE.BoxGeometry(0.1, 0.1, 0.1);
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
  // Narrow boxes (phones) must pull the camera back or the planet is cropped.
  let fit = 1;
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
    fit = Math.max(1, 0.86 / camera.aspect);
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
      targetZoom = journey.zoom * fit;
    } else {
      spin += dt * 0.08;
      targetX = 0.35;
      targetY = -2.0 + spin; // starts with Asia turning into view
      targetZoom = 7.6 * fit;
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
    // Only shift on wide boxes; on a phone the copy sits above, not beside.
    const visibleWidth = 2 * zoom * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    scene.position.x = camera.aspect > 1.2 ? shiftX * visibleWidth : 0;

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
        arc.baseMaterial.opacity = 0.5;
        arc.lit.visible = false;
        arc.head.visible = true;
        const phase = (t * 0.12 + LANES.findIndex((l) => l.id === arc.id) * 0.17) % 1;
        arc.head.position.copy(arc.points[Math.floor(phase * (count - 1))]);
      }
    }

    // Floating containers: decoration for the hero, noise during the journey.
    for (const f of floaters) {
      f.mesh.visible = !journey;
      if (journey) continue;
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
