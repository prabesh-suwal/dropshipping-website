import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { clientKey, consume, sweep } from "@/lib/rate-limit";
import { generateReference } from "@/lib/reference";
import { storage } from "@/lib/uploads/storage";
import { submitRequestSchema } from "@/lib/validation/request";

const REQUESTS_PER_WINDOW = 10;
const WINDOW_MS = 60 * 60 * 1000;
const REF_ATTEMPTS = 5;

export async function POST(request: Request) {
  sweep();

  const limit = consume(clientKey(request, "submit"), REQUESTS_PER_WINDOW, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "That's a lot of requests in an hour. Email us and we'll sort it out directly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "We could not read that request." }, { status: 400 });
  }

  // The client validates with this same schema; this is the copy that counts.
  const parsed = submitRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Some details are missing or invalid.", issues: parsed.error.issues },
      { status: 422 },
    );
  }

  const data = parsed.data;

  // Storage keys arrive from the client, so every one is checked against
  // storage before it is written to the database. Otherwise a crafted payload
  // could attach keys it never uploaded, or point at nothing at all.
  for (const item of data.items) {
    for (const attachment of item.attachments) {
      if (!(await storage.exists(attachment.storageKey))) {
        return NextResponse.json(
          { error: "One of those uploads is no longer available. Re-add it and try again." },
          { status: 409 },
        );
      }
    }
  }

  for (let attempt = 0; attempt < REF_ATTEMPTS; attempt += 1) {
    const ref = generateReference();

    try {
      const created = await prisma.sourcingRequest.create({
        data: {
          ref,
          status: "SUBMITTED",
          submittedAt: new Date(),
          contactEmail: data.contactEmail,
          contactName: data.contactName,
          company: data.company || null,
          phone: data.phone || null,
          destinationCountry: data.destinationCountry,
          shippingPreference: data.shippingPreference,
          notes: data.notes || null,
          items: {
            create: data.items.map((item, index) => ({
              position: index + 1,
              sourceUrl: item.sourceUrl || null,
              sourceMarketplace: item.sourceMarketplace ?? null,
              sourceItemId: item.sourceItemId || null,
              title: item.title || null,
              description: item.description || null,
              variations: item.variations || null,
              quantity: item.quantity,
              targetPriceCents: item.targetPriceCents ?? null,
              attachments: {
                create: item.attachments.map((attachment) => ({
                  kind: attachment.kind,
                  storageKey: attachment.storageKey,
                  originalName: attachment.originalName,
                  mimeType: attachment.mimeType,
                  sizeBytes: attachment.sizeBytes,
                })),
              },
            })),
          },
        },
        select: { ref: true },
      });

      return NextResponse.json({ ref: created.ref }, { status: 201 });
    } catch (error) {
      // P2002 is a unique violation — here, two requests drawing the same
      // reference. Astronomically unlikely, cheap to retry, so retry.
      const collision =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
      if (!collision) throw error;
    }
  }

  return NextResponse.json(
    { error: "We could not file that request. Try again in a moment." },
    { status: 500 },
  );
}
