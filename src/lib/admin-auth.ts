import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { constantTimeEqual } from "./crypto";

export const ADMIN_COOKIE_NAME = "tanglaw_admin_session";
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

function getAdminSecret(): string | null {
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminPassword) {
    return null;
  }
  const keyMaterial =
    process.env.LETTER_ENCRYPTION_KEY?.trim() || "tanglaw-admin-hmac-salt";
  return createHmac("sha256", keyMaterial).update(adminPassword).digest("hex");
}

export function verifyAdminPassword(candidate: string): boolean {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  if (!configured) {
    return false;
  }
  return constantTimeEqual(candidate, configured);
}

export function createAdminSessionToken(
  nowSeconds: number = Math.floor(Date.now() / 1000)
): string {
  const secret = getAdminSecret();
  if (!secret) {
    throw new Error("ADMIN_PASSWORD is not configured.");
  }
  const payload = Buffer.from(
    JSON.stringify({ exp: nowSeconds + SESSION_TTL_SECONDS }),
    "utf8"
  ).toString("base64url");
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  if (!token) {
    return false;
  }
  const secret = getAdminSecret();
  if (!secret) {
    return false;
  }
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) {
    return false;
  }
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (!constantTimeEqual(sig, expectedSig)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { exp?: number };
    return typeof parsed.exp === "number" && parsed.exp > nowSeconds;
  } catch {
    return false;
  }
}

export async function setAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, createAdminSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
