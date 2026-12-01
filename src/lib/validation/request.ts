import { z } from "zod";
import { MARKETPLACES } from "@/lib/sourcing/parse-link";

/**
 * One source of truth for what a valid sourcing request is. Imported by both
 * the wizard and the route handler, so a rule cannot drift between them.
 */

export const SHIPPING_PREFERENCES = ["EXPRESS", "AIR", "SEA", "CONSOLIDATED", "ADVISE"] as const;
export type ShippingPreference = (typeof SHIPPING_PREFERENCES)[number];

export const SHIPPING_PREFERENCE_COPY: Record<
  ShippingPreference,
  { label: string; detail: string }
> = {
  EXPRESS: { label: "Express courier", detail: "Small, urgent parcels" },
  AIR: { label: "Air freight", detail: "Mid-size, time-sensitive" },
  SEA: { label: "Sea freight", detail: "High volume, lowest cost per unit" },
  CONSOLIDATED: { label: "Consolidated", detail: "Several suppliers, one shipment" },
  ADVISE: { label: "Advise me", detail: "Recommend the best option for this order" },
};

export const ATTACHMENT_KINDS = ["PHOTO", "VIDEO"] as const;

export const attachmentSchema = z.object({
  kind: z.enum(ATTACHMENT_KINDS),
  storageKey: z.string().min(1),
  originalName: z.string().min(1).max(260),
  mimeType: z.string().min(1).max(120),
  sizeBytes: z.number().int().positive(),
});

export type AttachmentInput = z.infer<typeof attachmentSchema>;

export const MAX_ITEMS = 20;
export const MAX_ATTACHMENTS_PER_ITEM = 8;

export const requestItemSchema = z
  .object({
    sourceUrl: z.string().trim().max(2048).optional().or(z.literal("")),
    sourceMarketplace: z.enum(MARKETPLACES).optional(),
    sourceItemId: z.string().trim().max(64).optional(),
    title: z.string().trim().max(200).optional().or(z.literal("")),
    description: z.string().trim().max(4000).optional().or(z.literal("")),
    variations: z.string().trim().max(1000).optional().or(z.literal("")),
    quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(1_000_000),
    targetPriceCents: z.coerce.number().int().min(0).max(100_000_000).optional(),
    attachments: z.array(attachmentSchema).max(MAX_ATTACHMENTS_PER_ITEM).default([]),
  })
  .refine(
    (item) =>
      Boolean(item.sourceUrl?.trim()) ||
      Boolean(item.title?.trim()) ||
      Boolean(item.description?.trim()) ||
      item.attachments.length > 0,
    {
      message: "Add a link, a photo or video, or describe the product",
      path: ["description"],
    },
  );

export type RequestItemInput = z.input<typeof requestItemSchema>;

export const submitRequestSchema = z.object({
  items: z.array(requestItemSchema).min(1, "Add at least one product").max(MAX_ITEMS),
  destinationCountry: z.string().length(2, "Choose a destination country"),
  shippingPreference: z.enum(SHIPPING_PREFERENCES).default("ADVISE"),
  notes: z.string().trim().max(4000).optional().or(z.literal("")),
  contactName: z.string().trim().min(1, "Tell us who to reply to").max(120),
  contactEmail: z.email("Enter a valid email address").max(200),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
});

export type SubmitRequestInput = z.input<typeof submitRequestSchema>;
export type SubmitRequestOutput = z.output<typeof submitRequestSchema>;

/** Step 1 and 2 of the wizard, for validating a step before advancing. */
export const itemsStepSchema = submitRequestSchema.pick({ items: true });
export const shippingStepSchema = submitRequestSchema.pick({
  destinationCountry: true,
  shippingPreference: true,
  notes: true,
});
export const contactStepSchema = submitRequestSchema.pick({
  contactName: true,
  contactEmail: true,
  company: true,
  phone: true,
});
