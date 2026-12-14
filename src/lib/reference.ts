import { randomInt } from "node:crypto";

/**
 * Crockford-style alphabet: no I, L, O, U. A buyer reads this reference off a
 * screen and types it into /track, so characters that blur into each other are
 * removed rather than explained.
 */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const SUFFIX_LENGTH = 6;

export const REFERENCE_PATTERN = /^HC-\d{4}-[0-9ABCDEFGHJKMNPQRSTVWXYZ]{6}$/;

/**
 * Builds a public request reference, e.g. `HC-2026-K4R9TQ`.
 *
 * The suffix is random rather than sequential on purpose. References are the
 * only credential on the public tracking page, so a sequential counter would
 * both leak request volume and let anyone walk to another customer's request.
 */
export function generateReference(now: Date = new Date()): string {
  let suffix = "";
  for (let i = 0; i < SUFFIX_LENGTH; i += 1) {
    suffix += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `HC-${now.getUTCFullYear()}-${suffix}`;
}

/** Accepts what a human types: lowercase, stray spaces, missing hyphens. */
export function normalizeReference(input: string): string {
  const cleaned = input.trim().toUpperCase().replace(/[\s-]/g, "");
  const match = cleaned.match(/^HC(\d{4})([0-9ABCDEFGHJKMNPQRSTVWXYZ]{6})$/);
  return match ? `HC-${match[1]}-${match[2]}` : input.trim().toUpperCase();
}

export function isValidReference(input: string): boolean {
  return REFERENCE_PATTERN.test(normalizeReference(input));
}

export type ReferenceStatus = "empty" | "partial" | "valid" | "invalid";

/**
 * Where a half-typed reference stands, for feedback while the buyer types.
 * "partial" means it could still become valid, so it must not be flagged.
 */
export function referenceStatus(input: string): ReferenceStatus {
  const trimmed = input.trim();
  if (!trimmed) return "empty";
  if (isValidReference(trimmed)) return "valid";

  const compact = trimmed.toUpperCase().replace(/[\s-]/g, "");
  const couldGrow =
    compact.length < 12 &&
    /^(H|HC\d{0,4}|HC\d{4}[0-9ABCDEFGHJKMNPQRSTVWXYZ]{0,5})$/.test(compact);
  return couldGrow ? "partial" : "invalid";
}

/**
 * China-visit enquiries get their own prefix so staff can tell them from
 * sourcing requests at a glance, and so a visit reference can never be
 * mistaken for (or probe) the `/track` page.
 */
export const VISIT_REFERENCE_PATTERN = /^VC-\d{4}-[0-9ABCDEFGHJKMNPQRSTVWXYZ]{6}$/;

/** Builds a visit enquiry reference, e.g. `VC-2026-K4R9TQ`. Random for the same reason as above. */
export function generateVisitReference(now: Date = new Date()): string {
  return generateReference(now).replace(/^HC/, "VC");
}

/** Accepts what a human types: lowercase, stray spaces, missing hyphens. */
export function normalizeVisitReference(input: string): string {
  const cleaned = input.trim().toUpperCase().replace(/[\s-]/g, "");
  const match = cleaned.match(/^VC(\d{4})([0-9ABCDEFGHJKMNPQRSTVWXYZ]{6})$/);
  return match ? `VC-${match[1]}-${match[2]}` : input.trim().toUpperCase();
}

export function isValidVisitReference(input: string): boolean {
  return VISIT_REFERENCE_PATTERN.test(normalizeVisitReference(input));
}
