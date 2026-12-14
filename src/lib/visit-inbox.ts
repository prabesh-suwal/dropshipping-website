import type { Prisma } from "@prisma/client";

/** Filtering and search for the visit enquiries list, kept apart from the page so it can be tested. */

export const VISIT_STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "NEW", label: "New" },
  { id: "CONTACTED", label: "Contacted" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "CLOSED", label: "Closed" },
] as const;

export type VisitStatusFilter = (typeof VISIT_STATUS_FILTERS)[number]["id"];

export interface VisitQuery {
  status: VisitStatusFilter;
  q: string;
}

const MAX_SEARCH = 80;
const KNOWN = new Set<string>(VISIT_STATUS_FILTERS.map((f) => f.id));
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the URL. Anything unrecognised falls back to the default view. */
export function parseVisitQuery(params: {
  status?: string | string[];
  q?: string | string[];
}): VisitQuery {
  const status = first(params.status) ?? "all";
  return {
    status: (KNOWN.has(status) ? status : "all") as VisitStatusFilter,
    q: (first(params.q) ?? "").trim().slice(0, MAX_SEARCH),
  };
}

/** The URL for a view, leaving out whatever is the default. */
export function visitHref(query: Partial<VisitQuery>): string {
  const parts: string[] = [];
  if (query.status && query.status !== "all") parts.push(`status=${encodeURIComponent(query.status)}`);
  if (query.q) parts.push(`q=${encodeURIComponent(query.q)}`);
  return parts.length ? `/admin/visits?${parts.join("&")}` : "/admin/visits";
}

export function visitStatusWhere(status: VisitStatusFilter): Prisma.VisitEnquiryWhereInput {
  if (status === "all") return {};
  if (status === "open") return { status: { in: ["NEW", "CONTACTED"] } };
  return { status };
}

/** A reference starting with VC gets its hyphens back however far it has been typed. */
function referenceTerm(q: string): string {
  const compact = q.toUpperCase().replace(/[\s-]/g, "");
  if (!compact.startsWith("VC")) return q;
  const year = compact.slice(2, 6);
  const code = compact.slice(6);
  return `VC${year ? `-${year}` : ""}${code ? `-${code}` : ""}`;
}

export function visitSearchWhere(q: string) {
  if (!q) return undefined;
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  return {
    OR: [
      { ref: contains(referenceTerm(q)) },
      { name: contains(q) },
      { company: contains(q) },
      { email: contains(q) },
    ],
  };
}
