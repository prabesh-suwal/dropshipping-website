export interface FaqItem {
  q: string;
  a: string;
}

/** Rendered by the home FAQ and read by the FAQPage JSON-LD and llms-full.txt. */
export const FAQS: readonly FaqItem[] = [
  {
    q: "Do I need to know the supplier already?",
    a: "No. That is the job. Send a link, a photo from a trade show, or a description of what you want, and we identify who manufactures it. Most buyers come to us with a screenshot and nothing else.",
  },
  {
    q: "What does a quote actually include?",
    a: "Goods, domestic freight inside China, inspection, packaging, international freight, duties where we can estimate them, and our service fee — each on its own line. The quote states its currency, what it assumes, what it excludes and how long it holds. If a line looks wrong you can argue with that line.",
  },
  {
    q: "Is there a minimum order?",
    a: "We do not set one, but suppliers do, and it varies enormously by product. Part of what comes back in your quote is the real MOQ for the item you asked about, and where we could find a supplier willing to go lower.",
  },
  {
    q: "What happens if the goods are wrong?",
    a: "Every order is counted, checked against your specification and photographed at our Guangzhou warehouse before it ships, and you see those photographs. A problem caught there costs a conversation with the supplier. The same problem caught at your door costs a return shipment across the world.",
  },
  {
    q: "How do you charge?",
    a: "A service fee shown as its own line on the quote, separate from the supplier price. You can see what the goods cost and what we cost, which is the whole point of quoting line by line.",
  },
  {
    q: "Which countries do you ship to?",
    a: "Over forty, across the Americas, Europe, the Middle East, Africa, Asia and the Pacific. Freight cost and duties depend on the destination, so we price each shipment rather than publishing a rate card that would be out of date by the time you read it.",
  },
];
