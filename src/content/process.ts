export interface ProcessStage {
  label: string;
  body: string;
}

/** Rendered by /how-it-works and read by the HowTo JSON-LD and llms-full.txt. */
export const STAGES: readonly ProcessStage[] = [
  {
    label: "You send it",
    body: "A link from 1688, Taobao, Tmall, Alibaba, AliExpress, JD or Pinduoduo. A photo taken at a trade show. A video of a product on a competitor's shelf. A sentence describing what you need. Any of these is enough to start — you do not need to know who makes it.",
  },
  {
    label: "We find who makes it",
    body: "Our team in Guangzhou identifies the manufacturer rather than the reseller wherever we can, checks they are a real operating business, and negotiates at the volume you asked for. If the item you sent is not available, we come back with the closest thing that is, and tell you how it differs.",
  },
  {
    label: "You get a quote you can take apart",
    body: "Goods, domestic freight inside China, inspection, packaging, international freight, duties where we can estimate them, and our fee — each on its own line. The quote states the currency, how long it holds, what it assumes and what it excludes. Nothing is bought until you approve it.",
  },
  {
    label: "We buy, receive and inspect",
    body: "Goods arrive at our warehouse where they are counted, checked against your specification and photographed. You see the photographs. If something is wrong, it is caught in Guangzhou, not after it has crossed an ocean.",
  },
  {
    label: "We consolidate and ship",
    body: "Orders from several suppliers combine into one shipment, which is where most of the saving on freight comes from. We prepare customs documentation and hand over to the carrier with tracking that runs through to your door.",
  },
];
