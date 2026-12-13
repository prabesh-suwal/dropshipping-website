"use client";

import type { Marketplace } from "@/lib/sourcing/parse-link";
import type { ShippingPreference } from "@/lib/validation/request";

/**
 * The in-progress request, kept in localStorage so a buyer who pastes a link
 * on the homepage, wanders off and comes back still has their work.
 *
 * Attachments are uploaded the moment they are dropped, so the draft only ever
 * holds metadata — it stays small and survives serialisation.
 */

const STORAGE_KEY = "droppershub.draft.v1";
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export interface DraftAttachment {
  kind: "PHOTO" | "VIDEO";
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface DraftItem {
  /** Stable key for React lists; never sent to the server. */
  key: string;
  sourceUrl: string;
  sourceMarketplace?: Marketplace;
  sourceItemId?: string;
  title: string;
  description: string;
  variations: string;
  quantity: string;
  targetPrice: string;
  attachments: DraftAttachment[];
}

export interface Draft {
  items: DraftItem[];
  destinationCountry: string;
  shippingPreference: ShippingPreference;
  notes: string;
  contactName: string;
  contactEmail: string;
  company: string;
  phone: string;
  updatedAt: number;
}

export function newItem(partial: Partial<DraftItem> = {}): DraftItem {
  return {
    key: crypto.randomUUID(),
    sourceUrl: "",
    title: "",
    description: "",
    variations: "",
    quantity: "1",
    targetPrice: "",
    attachments: [],
    ...partial,
  };
}

export function emptyDraft(): Draft {
  return {
    items: [newItem()],
    destinationCountry: "",
    shippingPreference: "ADVISE",
    notes: "",
    contactName: "",
    contactEmail: "",
    company: "",
    phone: "",
    updatedAt: Date.now(),
  };
}

export function loadDraft(): Draft | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Draft;
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) return null;
    if (Date.now() - (parsed.updatedAt ?? 0) > MAX_AGE_MS) {
      clearDraft();
      return null;
    }
    return parsed;
  } catch {
    // Corrupt or hand-edited storage should never break the page.
    return null;
  }
}

export function saveDraft(draft: Draft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...draft, updatedAt: Date.now() }),
    );
  } catch {
    // Private browsing or a full quota — losing the draft is survivable,
    // breaking the wizard is not.
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
