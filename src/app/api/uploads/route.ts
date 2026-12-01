import { NextResponse } from "next/server";
import { clientKey, consume, sweep } from "@/lib/rate-limit";
import { MAX_VIDEO_BYTES, checkUpload } from "@/lib/uploads/sniff";
import { storage } from "@/lib/uploads/storage";

const UPLOADS_PER_WINDOW = 40;
const WINDOW_MS = 10 * 60 * 1000;

/**
 * Accepts one attachment and returns the metadata the wizard stores in its
 * draft. Files are uploaded as soon as they are dropped so the manifest can
 * show them immediately and the draft stays small enough for localStorage.
 */
export async function POST(request: Request) {
  sweep();

  const limit = consume(clientKey(request, "upload"), UPLOADS_PER_WINDOW, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Could not read that upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file was attached." }, { status: 400 });
  }

  // Cheap guard before buffering anything into memory.
  if (file.size > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: "That file is too large." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  // The declared MIME type and the filename are both client-controlled, so the
  // decision is made entirely from the bytes.
  const check = checkUpload(bytes, bytes.byteLength);
  if (!check.ok) {
    return NextResponse.json({ error: check.message }, { status: 415 });
  }

  const storageKey = await storage.put(bytes, check.type.extension);

  return NextResponse.json({
    kind: check.type.kind,
    storageKey,
    // Kept for display only; never used to build a path.
    originalName: file.name.slice(0, 260) || `upload.${check.type.extension}`,
    mimeType: check.type.mimeType,
    sizeBytes: bytes.byteLength,
  });
}
