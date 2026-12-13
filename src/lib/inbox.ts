
export const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "SUBMITTED", label: "New" },
  { id: "IN_REVIEW", label: "In review" },
  { id: "QUOTED", label: "Quoted" },
  { id: "APPROVED", label: "Approved" },
  { id: "CANCELLED", label: "Cancelled" },
] as const;

export type StatusFilter = (typeof STATUS_FILTERS)[number]["id"];

export interface InboxQuery {
  status: StatusFilter;
  q: string;
}

const MAX_SEARCH = 80;
const KNOWN = new Set<string>(STATUS_FILTERS.map((f) => f.id));
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the URL. Anything unrecognised falls back to the default view. */
export function parseInboxQuery(params: {
  status?: string | string[];
  q?: string | string[];
}): InboxQuery {
  const status = first(params.status) ?? "all";
  return {
    status: (KNOWN.has(status) ? status : "all") as StatusFilter,
    q: (first(params.q) ?? "").trim().slice(0, MAX_SEARCH),
  };
}

/** The URL for a view, leaving out whatever is the default. */
export function inboxHref(query: Partial<InboxQuery>): string {
  const parts: string[] = [];
  if (query.status && query.status !== "all") parts.push(`status=${encodeURIComponent(query.status)}`);
  if (query.q) parts.push(`q=${encodeURIComponent(query.q)}`);
  return parts.length ? `/admin?${parts.join("&")}` : "/admin";
}

/** Drafts are customers mid-form, never staff work. */
export function statusWhere(status: StatusFilter) {
  if (status === "all") return { status: { not: "DRAFT" as const } };
  if (status === "open") return { status: { in: ["SUBMITTED" as const, "IN_REVIEW" as const] } };
  return { status };
}

/**
 * What to look for in the reference column. A reference starting with HC is
 * given its hyphens back however far it has been typed ("hc2026zz" becomes
 * "HC-2026-ZZ"); anything else (such as the last six characters, which is how
 * staff quote one) is searched as it was typed.
 */
function referenceTerm(q: string): string {
  const compact = q.toUpperCase().replace(/[\s-]/g, "");
  if (!compact.startsWith("HC")) return q;
  const year = compact.slice(2, 6);
  const code = compact.slice(6);
  return `HC${year ? `-${year}` : ""}${code ? `-${code}` : ""}`;
}

export function searchWhere(q: string) {
  if (!q) return undefined;
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  return {
    OR: [
      { ref: contains(referenceTerm(q)) },
      { contactName: contains(q) },
      { company: contains(q) },
      { contactEmail: contains(q) },
    ],
  };
}

const HOUR = 3_600_000;

export function waitingHours(createdAt: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / HOUR));
}

/** The customer was promised a quote within 24 hours of filing. */
export function isOverdue(status: string, createdAt: Date, now: Date): boolean {
  return status === "SUBMITTED" && now.getTime() - createdAt.getTime() > 24 * HOUR;
}

export function formatWaiting(hours: number): string {
  if (hours < 1) return "<1h";
  if (hours < 48) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}
