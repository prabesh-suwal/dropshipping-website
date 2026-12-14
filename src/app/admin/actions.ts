"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPassword, endSession, isSignedIn, startSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { toCents } from "@/lib/quote-payload";
import { VISIT_STATUSES } from "@/lib/validation/visit-enquiry";

/** Every action below re-checks the session; none of them trust the caller. */
async function requireAdmin(): Promise<void> {
  if (!(await isSignedIn())) redirect("/admin/login");
}

export async function signIn(_state: { error?: string }, formData: FormData) {
  const password = String(formData.get("password") ?? "");

  if (!checkPassword(password)) {
    // Deliberately vague: a wrong password and an unset ADMIN_PASSWORD look
    // identical from outside.
    return { error: "That password is not right." };
  }

  await startSession();
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin/login");
}

const statusSchema = z.enum(["SUBMITTED", "IN_REVIEW", "QUOTED", "APPROVED", "CANCELLED"]);

export async function setRequestStatus(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("requestId") ?? "");
  const status = statusSchema.safeParse(formData.get("status"));
  if (!id || !status.success) return;

  await prisma.sourcingRequest.update({ where: { id }, data: { status: status.data } });
  revalidatePath("/admin");
}

export async function createQuotation(formData: FormData) {
  await requireAdmin();

  const requestId = String(formData.get("requestId") ?? "");
  if (!requestId) return;

  await prisma.quotation.create({ data: { requestId } });
  await prisma.sourcingRequest.update({
    where: { id: requestId },
    data: { status: "IN_REVIEW" },
  });
  revalidatePath("/admin");
}

const lineSchema = z.object({
  quotationId: z.string().min(1),
  kind: z.enum([
    "PRODUCT",
    "DOMESTIC_SHIPPING",
    "INSPECTION",
    "PACKAGING",
    "FREIGHT",
    "DUTIES",
    "SERVICE_FEE",
    "DISCOUNT",
  ]),
  label: z.string().trim().min(1).max(160),
});

export async function addQuoteLine(formData: FormData) {
  await requireAdmin();

  const parsed = lineSchema.safeParse({
    quotationId: formData.get("quotationId"),
    kind: formData.get("kind"),
    label: formData.get("label"),
  });
  const cents = toCents(String(formData.get("amount") ?? ""));

  if (!parsed.success || cents === undefined) return;

  const count = await prisma.quoteLine.count({
    where: { quotationId: parsed.data.quotationId },
  });

  await prisma.quoteLine.create({
    data: {
      quotationId: parsed.data.quotationId,
      position: count + 1,
      kind: parsed.data.kind,
      label: parsed.data.label,
      // A discount reduces the total, so it is stored negative regardless of
      // how the operator typed it.
      amountCents: parsed.data.kind === "DISCOUNT" ? -Math.abs(cents) : cents,
    },
  });

  revalidatePath("/admin");
}

export async function removeQuoteLine(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("lineId") ?? "");
  if (!id) return;

  await prisma.quoteLine.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/admin");
}

export async function sendQuotation(formData: FormData) {
  await requireAdmin();

  const quotationId = String(formData.get("quotationId") ?? "");
  if (!quotationId) return;

  const quotation = await prisma.quotation.update({
    where: { id: quotationId },
    data: {
      status: "SENT",
      validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
    select: { requestId: true },
  });

  await prisma.sourcingRequest.update({
    where: { id: quotation.requestId },
    data: { status: "QUOTED" },
  });

  revalidatePath("/admin");
}

const visitStatusSchema = z.enum(VISIT_STATUSES);

export async function setVisitStatus(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("enquiryId") ?? "");
  const status = visitStatusSchema.safeParse(formData.get("status"));
  if (!id || !status.success) return;

  await prisma.visitEnquiry
    .update({ where: { id }, data: { status: status.data } })
    .catch(() => undefined);
  revalidatePath("/admin/visits");
}
