import { renderOgCard } from "@/lib/seo/og-card";

export const alt = "Droppershub — Source anything from China, delivered worldwide";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgCard();
}
