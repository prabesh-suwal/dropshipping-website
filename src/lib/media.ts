/**
 * Every photograph on the site, named once.
 *
 * Alt text lives here with the file so a caption cannot drift from the image
 * it describes, and so swapping in Droppershub's own photography later means
 * editing one file. Provenance for each is in public/media/CREDITS.md.
 */
export interface Media {
  src: string;
  alt: string;
}

export const MEDIA = {
  heroPortNight: {
    src: "/media/hero-port-night.webp",
    alt: "A container ship berthed at night beneath floodlit gantry cranes",
  },
  cranesNight: {
    src: "/media/cranes-night.webp",
    alt: "Gantry cranes lit against the night sky at a container terminal",
  },
  portDay: {
    src: "/media/port-day.webp",
    alt: "Container ship and cranes working a busy port in daylight",
  },
  factoryAssembly: {
    src: "/media/factory-assembly.webp",
    alt: "Workers in blue uniforms along a factory assembly line",
  },
  warehouseAisle: {
    src: "/media/warehouse-aisle.webp",
    alt: "Warehouse aisle with cartons stacked high on racking",
  },
  inspectionEngineers: {
    src: "/media/inspection-engineers.webp",
    alt: "Engineers examining components on a factory floor",
  },
  airFreight: {
    src: "/media/air-freight.webp",
    alt: "Freight being loaded into the hold of an aircraft",
  },
  textileFactory: {
    src: "/media/textile-factory.webp",
    alt: "Machinery running inside an industrial textile factory",
  },
} as const satisfies Record<string, Media>;

export type MediaKey = keyof typeof MEDIA;
