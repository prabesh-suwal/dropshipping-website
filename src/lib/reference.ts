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
