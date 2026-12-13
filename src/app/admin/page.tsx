import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { AdminShell, StatusBadge } from "@/components/admin/shell";
import { InboxControls } from "@/components/admin/inbox-controls";
import { isSignedIn } from "@/lib/admin-auth";
import { countryName } from "@/lib/countries";
import { prisma } from "@/lib/db";
import {
  formatWaiting,
  isOverdue,
  parseInboxQuery,
  searchWhere,
  statusWhere,
  waitingHours,
  type StatusFilter,
} from "@/lib/inbox";

export const metadata: Metadata = {
  title: "Requests",
  robots: { index: false, follow: false },
};

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export default async function AdminInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  if (!(await isSignedIn())) redirect("/admin/login");

  const query = parseInboxQuery(await searchParams);
  const now = new Date();
  const search = searchWhere(query.q);

  const [requests, grouped] = await Promise.all([
    prisma.sourcingRequest.findMany({
      where: { ...statusWhere(query.status), ...search },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        items: { select: { quantity: true, _count: { select: { attachments: true } } } },
        _count: { select: { items: true } },
      },
    }),
    // Counts follow the search but not the status chip, so each chip shows what
    // clicking it would give you.
    prisma.sourcingRequest.groupBy({
      by: ["status"],
      where: { status: { not: "DRAFT" }, ...search },
      _count: { _all: true },
    }),
  ]);

  const byStatus = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  const counts: Record<StatusFilter, number> = {
    all: grouped.reduce((sum, g) => sum + g._count._all, 0),
    open: (byStatus.SUBMITTED ?? 0) + (byStatus.IN_REVIEW ?? 0),
    SUBMITTED: byStatus.SUBMITTED ?? 0,
    IN_REVIEW: byStatus.IN_REVIEW ?? 0,
    QUOTED: byStatus.QUOTED ?? 0,
    APPROVED: byStatus.APPROVED ?? 0,
    CANCELLED: byStatus.CANCELLED ?? 0,
  };
  const overdue = requests.filter((r) => isOverdue(r.status, r.createdAt, now)).length;
  const filtered = query.q !== "" || query.status !== "all";

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1 className="display mt-3 text-3xl">Sourcing requests</h1>
        </div>
        <p className="font-mono text-xs tabular-nums text-ink-muted">
          {counts.open} open · {counts.all} total
          {overdue > 0 && <span className="font-medium text-flag"> · {overdue} overdue</span>}
        </p>
      </div>

      <InboxControls query={query} counts={counts} />
      <p aria-live="polite" className="sr-only">
        {requests.length} {requests.length === 1 ? "request" : "requests"} shown
      </p>

      {requests.length === 0 ? (
        <div className="mt-8 grid place-items-center rounded-lg border border-dashed border-hairline-strong bg-surface py-20 text-center">
          <Inbox className="size-6 text-ink-faint" aria-hidden />
          <p className="mt-4 font-display text-base font-bold text-ink">
            {filtered ? "No requests match." : "No requests yet"}
          </p>
          <p className="mt-1.5 max-w-xs text-sm text-ink-muted">
            {filtered
              ? "Try a different status or search."
              : "Submitted requests land here the moment a customer files one."}
          </p>
          {filtered && (
            <Link
              href="/admin"
              className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
            >
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-md border border-hairline bg-surface shadow-card">
          <table className="w-full min-w-[940px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-surface-sunk">
                {["Reference", "Received", "Customer", "Destination", "Lines", "Units", "Status", "Waiting"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 py-3 font-mono text-xs uppercase tracking-[0.14em] font-medium text-ink-faint"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => {
                const units = request.items.reduce((sum, item) => sum + item.quantity, 0);
                const media = request.items.reduce(
                  (sum, item) => sum + item._count.attachments,
                  0,
                );

                return (
                  <tr
                    key={request.id}
                    className="border-b border-hairline/70 transition-colors last:border-0 hover:bg-surface-sunk/60"
                  >
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/admin/${request.ref}`}
                        className="whitespace-nowrap font-mono text-sm font-medium text-ink underline-offset-4 hover:underline"
                      >
                        {request.ref}
                      </Link>
                      {media > 0 && (
                        <span className="ml-2 font-mono text-xs text-ink-faint">
                          {media} media
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs tabular-nums text-ink-muted">
                      {DATE_FORMAT.format(request.createdAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="block text-sm text-ink">{request.contactName}</span>
                      <span className="block text-xs text-ink-muted">
                        {request.company || request.contactEmail}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-sm text-ink-muted">
                      {countryName(request.destinationCountry)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-sm tabular-nums text-ink">
                      {request._count.items}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-sm tabular-nums text-ink">
                      {units.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                      {isOverdue(request.status, request.createdAt, now) ? (
                        <span className="font-medium text-flag">
                          Overdue {formatWaiting(waitingHours(request.createdAt, now))}
                        </span>
                      ) : (
                        <span className="text-ink-muted">
                          {formatWaiting(waitingHours(request.createdAt, now))}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
