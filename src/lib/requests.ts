import "server-only";
import { prisma } from "@/lib/db";
import { isValidReference, normalizeReference } from "@/lib/reference";

/** Everything the confirmation and tracking pages render, in one query. */
export async function getRequestByRef(rawRef: string) {
  // Reject anything not shaped like a reference before touching the database,
  // so the tracking page cannot be used to probe with arbitrary strings.
  if (!isValidReference(rawRef)) return null;

  return prisma.sourcingRequest.findUnique({
    where: { ref: normalizeReference(rawRef) },
    include: {
      items: {
        orderBy: { position: "asc" },
        include: { attachments: { orderBy: { createdAt: "asc" } } },
      },
      quotations: {
        where: { status: { in: ["SENT", "APPROVED"] } },
        orderBy: { createdAt: "desc" },
        include: { lines: { orderBy: { position: "asc" } } },
      },
    },
  });
}

export type RequestWithItems = NonNullable<Awaited<ReturnType<typeof getRequestByRef>>>;
