import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * Phase 1 admin access: one shared password, held in the environment.
 *
 * This is the smallest thing that is actually safe for an internal tool with a
 * handful of staff — constant-time comparison, an HMAC-signed session cookie
 * with an expiry, httpOnly and SameSite=Lax. It is explicitly not a user
 * system; per-person accounts and roles arrive with Phase 2 and replace this
 * file rather than extending it.
 */

const COOKIE_NAME = "hc_admin";
const SESSION_MS = 12 * 60 * 60 * 1000;

function secret(): string {
  const value = process.env.ADMIN_SESSION_SECRET;
  if (!value) throw new Error("ADMIN_SESSION_SECRET is not set");
  return value;
}

function sign(expiresAt: number): string {
  return createHmac("sha256", secret()).update(String(expiresAt)).digest("hex");
}

/** Compares two strings without leaking where they first differ. */
function constantTimeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  // timingSafeEqual throws on length mismatch, which would itself be a leak,
  // so pad to a fixed-width digest before comparing.
  const leftDigest = createHmac("sha256", secret()).update(left).digest();
  const rightDigest = createHmac("sha256", secret()).update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
}

export function checkPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return constantTimeEquals(candidate, expected);
}

export async function startSession(): Promise<void> {
  const expiresAt = Date.now() + SESSION_MS;
  const store = await cookies();

  store.set(COOKIE_NAME, `${expiresAt}.${sign(expiresAt)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_MS / 1000),
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isSignedIn(): Promise<boolean> {
  // Session expiry is checked against the clock, and a partially prerendered
  // route would otherwise bake in the build-time answer. connection() pins
  // this to request time wherever it is called — pages and actions alike.
  await connection();

  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return false;

  const [rawExpiry, signature] = value.split(".");
  const expiresAt = Number(rawExpiry);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now() || !signature) return false;

  return constantTimeEquals(signature, sign(expiresAt));
}
