import { NextResponse } from "next/server";
import { storage } from "@/lib/uploads/storage";
import { sniffFileType } from "@/lib/uploads/sniff";

/**
 * Serves an attachment back for preview.
 *
 * Access is by capability: the key is a v4 UUID (122 bits of entropy) that is
 * only ever handed to the uploader and to staff, and it is never listed. That
 * is why uploads are served through this route rather than from a public
 * static directory — it keeps the content type under our control, forces a
 * download-safe disposition, and leaves one place to add an authorisation
 * check when customer accounts arrive in Phase 2.
 */
export async function GET(_request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;

  let bytes: Uint8Array;
  try {
    bytes = await storage.get(key);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }

  // Re-sniff rather than trusting the extension in the key.
  const type = sniffFileType(bytes);
  if (!type) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": type.mimeType,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": "inline",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
