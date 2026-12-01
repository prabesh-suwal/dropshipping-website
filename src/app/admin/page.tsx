import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { AdminShell, StatusBadge } from "@/components/admin/shell";
import { isSignedIn } from "@/lib/admin-auth";
import { countryName } from "@/lib/countries";
import { prisma } from "@/lib/db";

// Reads cookies and the database per request, so there is nothing to
// prerender. Opt out of the cacheComponents prerender pass explicitly.
export const instant = false;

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

export default async function AdminInboxPage() {
  if (!(await isSignedIn())) redirect("/admin/login");

  const requests = await prisma.sourcingRequest.findMany({
    where: { status: { not: "DRAFT" } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      items: { select: { quantity: true, _count: { select: { attachments: true } } } },
      _count: { select: { items: true } },
    },
  });

  const open = requests.filter((r) => r.status === "SUBMITTED" || r.status === "IN_REVIEW").length;

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1 className="display mt-3 text-[1.875rem]">Sourcing requests</h1>
        </div>
        <p className="font-mono text-[0.75rem] tabular-nums text-ink-muted">
          {open} open · {requests.length} total
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="mt-10 grid place-items-center rounded-[12px] border border-dashed border-hairline-strong bg-surface py-20 text-center">
          <Inbox className="size-6 text-ink-faint" aria-hidden />
          <p className="mt-4 font-display text-[1.0625rem] font-bold text-ink">
            No requests yet
          </p>
          <p className="mt-1.5 max-w-xs text-[0.875rem] text-ink-muted">
            Submitted requests land here the moment a customer files one.
          </p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-[10px] border border-hairline bg-surface shadow-card">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-surface-sunk">
                {["Reference", "Received", "Customer", "Destination", "Lines", "Units", "Status"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-[0.14em] font-medium text-ink-faint"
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
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/${request.ref}`}
                        className="font-mono text-[0.8125rem] font-medium text-ink underline-offset-4 hover:underline"
                      >
                        {request.ref}
                      </Link>
                      {media > 0 && (
                        <span className="ml-2 font-mono text-[0.6875rem] text-ink-faint">
                          {media} media
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[0.75rem] tabular-nums text-ink-muted">
                      {DATE_FORMAT.format(request.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="block text-[0.875rem] text-ink">{request.contactName}</span>
                      <span className="block text-[0.75rem] text-ink-muted">
                        {request.company || request.contactEmail}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[0.875rem] text-ink-muted">
                      {countryName(request.destinationCountry)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[0.8125rem] tabular-nums text-ink">
                      {request._count.items}
                    </td>
                    <td className="px-4 py-3 font-mono text-[0.8125rem] tabular-nums text-ink">
                      {units.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={request.status} />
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
