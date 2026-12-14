import { z } from "zod";

/**
 * One source of truth for what a valid China-visit enquiry is. Imported by the
 * form and the route handler, so a rule cannot drift between them.
 */

export const MAX_GROUP_SIZE = 50;

export const VISIT_STATUSES = ["NEW", "CONTACTED", "CONFIRMED", "CLOSED"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export const visitEnquirySchema = z.object({
  name: z.string().trim().min(1, "Tell us who to reply to").max(120),
  email: z.email("Enter a valid email address").max(200),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  preferredDates: z
    .string()
    .trim()
    .min(1, "Tell us roughly when you would come")
    .max(120, "Keep this short, for example “late April”"),
  groupSize: z.coerce
    .number("Enter how many people are coming")
    .int("Enter a whole number")
    .min(1, "At least one person")
    .max(MAX_GROUP_SIZE, `For groups over ${MAX_GROUP_SIZE}, tell us in the notes and enter ${MAX_GROUP_SIZE}`),
  notes: z.string().trim().max(4000).optional().or(z.literal("")),
  /**
   * Honeypot. Hidden from people; naive bots fill every field. The route
   * answers a filled one with a fake success and stores nothing.
   */
  website: z.string().max(500).optional(),
});

export type VisitEnquiryInput = z.input<typeof visitEnquirySchema>;
export type VisitEnquiryOutput = z.output<typeof visitEnquirySchema>;
