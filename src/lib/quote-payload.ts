import type { Draft } from "@/lib/draft";
import type { SubmitRequestInput } from "@/lib/validation/request";

/**
 * Turns the draft (all strings, because it came from form inputs) into the
 * payload shape the schema validates.
 *
 * Kept apart from the wizard so the string→number edges — empty quantity,
 * a price typed as "1,299.50", a blank optional field — are testable without
 * rendering anything.
 */

function cleanNumber(input: string): string {
  return input.replace(/[,\s$]/g, "");
}

/**
 * Dollars as typed → integer cents. Returns undefined for blank/unparseable.
 *
 * The digits are read out of the string rather than multiplied as a float:
 * `1.005 * 100` is 100.49999999999999 in binary floating point, so the obvious
 * `Math.round(Number(x) * 100)` quietly rounds a customer's price *down*.
 * Money never goes through a float here.
 */
export function toCents(input: string): number | undefined {
  const cleaned = cleanNumber(input);
  if (!cleaned) return undefined;

  const match = cleaned.match(/^(\d*)(?:\.(\d+))?$/);
  if (!match) return undefined;

  const [, whole = "", fraction = ""] = match;
  if (!whole && !fraction) return undefined;

  const centsDigits = `${fraction}00`.slice(0, 2);
  let cents = Number(whole || "0") * 100 + Number(centsDigits);

  // Half-up on the third decimal, decided digit-wise.
  if (fraction.length > 2 && fraction.charCodeAt(2) - 48 >= 5) cents += 1;

  return Number.isSafeInteger(cents) ? cents : undefined;
}

export function toQuantity(input: string): number {
  const cleaned = cleanNumber(input);
  const value = Number(cleaned);
  // 0 rather than NaN: the schema's "at least 1" message is the right error
  // for a blank quantity, and NaN would produce a confusing type error.
  return Number.isFinite(value) ? Math.trunc(value) : 0;
}

function orUndefined(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function draftToPayload(draft: Draft): SubmitRequestInput {
  return {
    items: draft.items.map((item) => ({
      sourceUrl: orUndefined(item.sourceUrl),
      sourceMarketplace: item.sourceMarketplace,
      sourceItemId: orUndefined(item.sourceItemId ?? ""),
      title: orUndefined(item.title),
      description: orUndefined(item.description),
      variations: orUndefined(item.variations),
      quantity: toQuantity(item.quantity),
      targetPriceCents: toCents(item.targetPrice),
      attachments: item.attachments,
    })),
    destinationCountry: draft.destinationCountry,
    shippingPreference: draft.shippingPreference,
    notes: orUndefined(draft.notes),
    contactName: draft.contactName.trim(),
    contactEmail: draft.contactEmail.trim(),
    company: orUndefined(draft.company),
    phone: orUndefined(draft.phone),
  };
}

export function formatCents(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}
