import { describe, expect, it } from "vitest";
import {
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  checkUpload,
  formatBytes,
  sniffFileType,
} from "./sniff";

function bytes(...values: Array<number | string>): Uint8Array {
  const out: number[] = [];
  for (const value of values) {
    if (typeof value === "number") out.push(value);
    else for (const char of value) out.push(char.charCodeAt(0));
  }
  return Uint8Array.from(out);
}

const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00);
const WEBP = bytes("RIFF", 0x24, 0x00, 0x00, 0x00, "WEBPVP8 ");
const WEBM = bytes(0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00);
const MP4 = bytes(0x00, 0x00, 0x00, 0x20, "ftypisom");
const MOV = bytes(0x00, 0x00, 0x00, 0x14, "ftypqt  ");

describe("sniffFileType", () => {
  it.each([
    [JPEG, "image/jpeg", "PHOTO"],
    [PNG, "image/png", "PHOTO"],
    [WEBP, "image/webp", "PHOTO"],
    [WEBM, "video/webm", "VIDEO"],
    [MP4, "video/mp4", "VIDEO"],
    [MOV, "video/quicktime", "VIDEO"],
  ])("recognises %#  as %s", (input, mimeType, kind) => {
    const result = sniffFileType(input as Uint8Array);
    expect(result?.mimeType).toBe(mimeType);
    expect(result?.kind).toBe(kind);
  });

  it.each([
    ["an empty buffer", bytes()],
    ["a truncated signature", bytes(0xff, 0xd8)],
    ["a PDF", bytes("%PDF-1.7")],
    ["a ZIP", bytes(0x50, 0x4b, 0x03, 0x04)],
    ["an ELF binary", bytes(0x7f, "ELF")],
    ["a shell script", bytes("#!/bin/sh\n")],
    ["plain text", bytes("hello world")],
  ])("rejects %s", (_label, input) => {
    expect(sniffFileType(input)).toBeNull();
  });

  it("ignores a RIFF container that is not WebP", () => {
    expect(sniffFileType(bytes("RIFF", 0x24, 0, 0, 0, "WAVEfmt "))).toBeNull();
  });
});

describe("checkUpload", () => {
  it("accepts a well-formed image inside the limit", () => {
    const result = checkUpload(JPEG, 2 * 1024 * 1024);
    expect(result.ok).toBe(true);
  });

  it("rejects an executable renamed to .jpg", () => {
    const result = checkUpload(bytes(0x7f, "ELF"), 1024);
    expect(result).toMatchObject({ ok: false, reason: "unsupported-type" });
  });

  it("rejects an image over the image limit", () => {
    const result = checkUpload(PNG, MAX_PHOTO_BYTES + 1);
    expect(result).toMatchObject({ ok: false, reason: "too-large" });
  });

  it("allows a video far above the image limit", () => {
    expect(checkUpload(MP4, MAX_PHOTO_BYTES + 1).ok).toBe(true);
  });

  it("rejects a video over the video limit", () => {
    expect(checkUpload(MP4, MAX_VIDEO_BYTES + 1)).toMatchObject({
      ok: false,
      reason: "too-large",
    });
  });

  it("rejects an empty file", () => {
    expect(checkUpload(JPEG, 0)).toMatchObject({ ok: false, reason: "empty" });
  });

  it("names the actual size in the too-large message", () => {
    const result = checkUpload(PNG, 12 * 1024 * 1024);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("12.0 MB");
  });
});

describe("formatBytes", () => {
  it.each([
    [512, "512 B"],
    [2048, "2 KB"],
    [5 * 1024 * 1024, "5.0 MB"],
  ])("formats %d as %s", (input, expected) => {
    expect(formatBytes(input)).toBe(expected);
  });
});
