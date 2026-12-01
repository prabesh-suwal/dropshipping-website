/**
 * Decides what a file actually is by reading its leading bytes.
 *
 * The browser-declared Content-Type and the filename extension are both
 * attacker-controlled, so neither is trusted. Everything the server stores is
 * sniffed first and rejected if the bytes disagree with the claim.
 */

export type AttachmentKind = "PHOTO" | "VIDEO";

export interface SniffResult {
  mimeType: string;
  kind: AttachmentKind;
  extension: string;
}

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;

/** Browser `accept` attribute value, derived so it cannot drift from the server. */
export const ACCEPT_ATTRIBUTE = [...ACCEPTED_PHOTO_TYPES, ...ACCEPTED_VIDEO_TYPES].join(",");

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((byte, i) => bytes[offset + i] === byte);
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  if (bytes.length < start + length) return "";
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

/** Returns what the bytes are, or null when it is not a format we accept. */
export function sniffFileType(bytes: Uint8Array): SniffResult | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { mimeType: "image/jpeg", kind: "PHOTO", extension: "jpg" };
  }

  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: "image/png", kind: "PHOTO", extension: "png" };
  }

  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
    return { mimeType: "image/webp", kind: "PHOTO", extension: "webp" };
  }

  // EBML header — WebM and Matroska share it.
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) {
    return { mimeType: "video/webm", kind: "VIDEO", extension: "webm" };
  }

  // ISO base media: a size field, then the 'ftyp' box.
  if (ascii(bytes, 4, 4) === "ftyp") {
    const brand = ascii(bytes, 8, 4);
    if (brand === "qt  ") {
      return { mimeType: "video/quicktime", kind: "VIDEO", extension: "mov" };
    }
    return { mimeType: "video/mp4", kind: "VIDEO", extension: "mp4" };
  }

  return null;
}

export function maxBytesFor(kind: AttachmentKind): number {
  return kind === "PHOTO" ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type UploadRejection =
  | { ok: false; reason: "unsupported-type"; message: string }
  | { ok: false; reason: "too-large"; message: string }
  | { ok: false; reason: "empty"; message: string };

export type UploadCheck = { ok: true; type: SniffResult } | UploadRejection;

/** The single gate every uploaded byte passes through. */
export function checkUpload(bytes: Uint8Array, sizeBytes: number): UploadCheck {
  if (sizeBytes <= 0) {
    return { ok: false, reason: "empty", message: "That file is empty." };
  }

  const type = sniffFileType(bytes);
  if (!type) {
    return {
      ok: false,
      reason: "unsupported-type",
      message: "Upload a JPG, PNG or WebP image, or an MP4, WebM or MOV video.",
    };
  }

  const limit = maxBytesFor(type.kind);
  if (sizeBytes > limit) {
    return {
      ok: false,
      reason: "too-large",
      message: `${type.kind === "PHOTO" ? "Images" : "Videos"} can be up to ${formatBytes(limit)}. This one is ${formatBytes(sizeBytes)}.`,
    };
  }

  return { ok: true, type };
}
