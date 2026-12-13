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
