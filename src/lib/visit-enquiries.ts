import "server-only";
import { prisma } from "@/lib/db";
import { isValidVisitReference, normalizeVisitReference } from "@/lib/reference";

/** One enquiry by its public reference, or null for anything not shaped like one. */
export async function getVisitEnquiryByRef(rawRef: string) {
  // Reject anything not shaped like a reference before touching the database.
  if (!isValidVisitReference(rawRef)) return null;
  return prisma.visitEnquiry.findUnique({ where: { ref: normalizeVisitReference(rawRef) } });
}
