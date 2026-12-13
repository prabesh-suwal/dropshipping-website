// Draft copy for owner review: every line below must be confirmed before launch.

export interface TripStage {
  id: "arrive" | "factory" | "meet" | "inspect";
  day: string;
  title: string;
  body: string;
  media: "airFreight" | "factoryAssembly" | "textileFactory" | "inspectionEngineers";
}

export const TRIP_STAGES: readonly TripStage[] = [
  {
    id: "arrive",
    day: "Arrive",
    title: "We meet you at the airport",
    body: "A member of our Guangzhou team greets you, takes you to your hotel and walks you through the days ahead. Transfers and logistics are already arranged.",
    media: "airFreight",
  },
  {
    id: "factory",
    day: "Factory floor",
    title: "See where it is really made",
    body: "We take you to the factories we have lined up, with an interpreter beside you, so you see the production line rather than a sales room.",
    media: "factoryAssembly",
  },
  {
    id: "meet",
    day: "Meetings",
    title: "Meet suppliers with us in the room",
    body: "We have already checked who is a real manufacturer. We negotiate with you, in Mandarin, at your volume, and show you where each price comes from.",
    media: "textileFactory",
  },
  {
    id: "inspect",
    day: "Inspection",
    title: "Check it before you commit",
    body: "Samples and finished goods are checked against your specification on the spot. If you place an order, it ships through us under one itemised quote.",
    media: "inspectionEngineers",
  },
];

export interface ItineraryDay {
  day: string;
  title: string;
  detail: string;
}

export const ITINERARY: readonly ItineraryDay[] = [
  { day: "Day 1", title: "Arrive and settle in", detail: "Airport pickup, hotel check-in, a briefing on the week and your shortlist." },
  { day: "Day 2", title: "Factory visits", detail: "Two or three production sites, with an interpreter and our sourcing lead." },
  { day: "Day 3", title: "Supplier meetings", detail: "Price and terms discussed with us at the table, samples reviewed." },
  { day: "Day 4", title: "Inspection and decisions", detail: "Quality checks on samples, then your go or no-go on each supplier." },
  { day: "Day 5", title: "Wrap-up and departure", detail: "A written summary of what was agreed, and transfers to the airport." },
];

/** Which of the four stages a 0..1 scroll progress falls in. */
export function tripStage(progress: number): 0 | 1 | 2 | 3 {
  if (!Number.isFinite(progress)) return 0;
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(3, Math.floor(p * 4)) as 0 | 1 | 2 | 3;
}
