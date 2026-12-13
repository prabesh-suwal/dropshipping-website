/** Set in .env (NEXT_PUBLIC_CONTACT_EMAIL). Empty means "not configured yet". */
export const CONTACT_EMAIL = (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "").trim();

export function mailtoHref(email: string, subject: string): string | null {
  if (!email) return null;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}
