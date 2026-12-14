import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plane, Search } from "lucide-react";
import { AdminShell, StatusBadge } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { isSignedIn } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { formatWaiting, waitingHours } from "@/lib/inbox";
import {
  VISIT_STATUS_FILTERS,
  parseVisitQuery,
  visitHref,
  visitSearchWhere,
  visitStatusWhere,
  type VisitStatusFilter,
} from "@/lib/visit-inbox";

export const metadata: Metadata = {
  title: "Visit enquiries",
  robots: { index: false, follow: false },
};

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export default async function AdminVisitsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  if (!(await isSignedIn())) redirect("/admin/login");

  const query = parseVisitQuery(await searchParams);
  const now = new Date();
  const search = visitSearchWhere(query.q);

  const [enquiries, grouped] = await Promise.all([
    prisma.visitEnquiry.findMany({
      where: { ...visitStatusWhere(query.status), ...search },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    // Counts follow the search but not the status chip, so each chip shows what
    // clicking it would give you.
    prisma.visitEnquiry.groupBy({ by: ["status"], where: { ...search }, _count: { _all: true } }),
  ]);

  const byStatus = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  const counts: Record<VisitStatusFilter, number> = {
    all: grouped.reduce((sum, g) => sum + g._count._all, 0),
    open: (byStatus.NEW ?? 0) + (byStatus.CONTACTED ?? 0),
    NEW: byStatus.NEW ?? 0,
    CONTACTED: byStatus.CONTACTED ?? 0,
    CONFIRMED: byStatus.CONFIRMED ?? 0,
    CLOSED: byStatus.CLOSED ?? 0,
  };
  const filtered = query.q !== "" || query.status !== "all";

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1 className="display mt-3 text-3xl">Visit enquiries</h1>
        </div>
        <p className="font-mono text-xs tabular-nums text-ink-muted">
          {counts.open} open · {counts.all} total
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {VISIT_STATUS_FILTERS.map((filter) => {
            const active = filter.id === query.status;
            return (
              <Link
                key={filter.id}
                href={visitHref({ status: filter.id, q: query.q })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm transition-colors",
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline-strong text-ink-muted hover:border-ink-faint hover:text-ink",
                )}
              >
                {filter.label}
                <span
                  className={cn(
                    "font-mono text-xs tabular-nums",
                    active ? "text-paper/70" : "text-ink-faint",
                  )}
                >
                  {counts[filter.id]}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* A plain GET form: works without JavaScript and every view is a URL. */}
        <form
          action="/admin/visits"
          role="search"
          className="flex h-11 w-full items-center gap-2 rounded-md border border-hairline-strong bg-surface pl-3 pr-1 transition-colors focus-within:border-teal lg:max-w-sm"
        >
          {query.status !== "all" && <input type="hidden" name="status" value={query.status} />}
          <Search className="size-4 shrink-0 text-ink-faint" aria-hidden />
          <input
            type="search"
            name="q"
            defaultValue={query.q}
            placeholder="Reference, name, company, email"
            aria-label="Search visit enquiries"
            autoComplete="off"
            spellCheck={false}
            className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint [&::-webkit-search-cancel-button]:hidden"
          />
          <Button type="submit" variant="ghost" size="sm" className="h-9 shrink-0 px-3">
            Search
          </Button>
        </form>
      </div>

      <p aria-live="polite" className="sr-only">
        {enquiries.length} {enquiries.length === 1 ? "enquiry" : "enquiries"} shown
      </p>

      {enquiries.length === 0 ? (
        <div className="mt-8 grid place-items-center rounded-lg border border-dashed border-hairline-strong bg-surface py-20 text-center">
          <Plane className="size-6 text-ink-faint" aria-hidden />
          <p className="mt-4 font-display text-base font-bold text-ink">
            {filtered ? "No enquiries match." : "No visit enquiries yet"}
          </p>
          <p className="mt-1.5 max-w-xs text-sm text-ink-muted">
            {filtered
              ? "Try a different status or search."
              : "Enquiries from the China visits page land here the moment someone sends one."}
          </p>
          {filtered && (
            <Link
              href="/admin/visits"
              className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
            >
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-md border border-hairline bg-surface shadow-card">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-surface-sunk">
                {["Reference", "Received", "Visitor", "Dates", "Group", "Status", "Waiting"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 py-3 font-mono text-xs font-medium uppercase tracking-[0.14em] text-ink-faint"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {enquiries.map((enquiry) => (
                <tr
                  key={enquiry.id}
                  className="border-b border-hairline/70 transition-colors last:border-0 hover:bg-surface-sunk/60"
                >
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/admin/visits/${enquiry.ref}`}
                      className="whitespace-nowrap font-mono text-sm font-medium text-ink underline-offset-4 hover:underline"
                    >
                      {enquiry.ref}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs tabular-nums text-ink-muted">
                    {DATE_FORMAT.format(enquiry.createdAt)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="block text-sm text-ink">{enquiry.name}</span>
                    <span className="block text-xs text-ink-muted">
                      {enquiry.company || enquiry.email}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-sm text-ink-muted">{enquiry.preferredDates}</td>
                  <td className="px-4 py-2.5 font-mono text-sm tabular-nums text-ink">
                    {enquiry.groupSize}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={enquiry.status} />
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-ink-muted">
                    {formatWaiting(waitingHours(enquiry.createdAt, now))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
