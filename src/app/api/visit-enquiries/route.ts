import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { clientKey, consume, sweep } from "@/lib/rate-limit";
import { generateVisitReference } from "@/lib/reference";
import { visitEnquirySchema } from "@/lib/validation/visit-enquiry";

// Tighter than the quote flow's 10: this form is a handful of text fields, so a
// real visitor rarely sends more than one.
const ENQUIRIES_PER_WINDOW = 5;
const WINDOW_MS = 60 * 60 * 1000;
const REF_ATTEMPTS = 5;

export async function POST(request: Request) {
  sweep();

  const limit = consume(clientKey(request, "visit"), ENQUIRIES_PER_WINDOW, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "That's a lot of enquiries in an hour. Please try again a little later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "We could not read that enquiry." }, { status: 400 });
  }

  // The form validates with this same schema; this is the copy that counts.
  const parsed = visitEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Some details are missing or invalid.", issues: parsed.error.issues },
      { status: 422 },
    );
  }

  const { website, ...data } = parsed.data;

  // A person never sees the honeypot field. Answer exactly as a success would,
  // so a bot learns nothing, and store nothing.
  if (website?.trim()) {
    return NextResponse.json({ ref: generateVisitReference() }, { status: 201 });
  }

  for (let attempt = 0; attempt < REF_ATTEMPTS; attempt += 1) {
    const ref = generateVisitReference();

    try {
      const created = await prisma.visitEnquiry.create({
        data: {
          ref,
          name: data.name,
          email: data.email,
          company: data.company || null,
          preferredDates: data.preferredDates,
          groupSize: data.groupSize,
          notes: data.notes || null,
        },
        select: { ref: true },
      });

      return NextResponse.json({ ref: created.ref }, { status: 201 });
    } catch (error) {
      // P2002 is a unique violation: two enquiries drawing the same reference.
      const collision =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
      if (!collision) throw error;
    }
  }

  return NextResponse.json(
    { error: "We could not file that enquiry. Try again in a moment." },
    { status: 500 },
  );
}
