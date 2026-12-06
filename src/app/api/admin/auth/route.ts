import { NextRequest, NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  isAdminAuthenticated,
  setAdminSessionCookie,
  verifyAdminPassword,
} from "@/lib/admin-auth";
import { checkRateLimit } from "@/lib/rate-limit";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function GET() {
  const configured = Boolean(process.env.ADMIN_PASSWORD?.trim());
  const authenticated = configured ? await isAdminAuthenticated() : false;
  return NextResponse.json({ authenticated, configured });
}

export async function POST(request: NextRequest) {
  if (!process.env.ADMIN_PASSWORD?.trim()) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not configured in environment variables." },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`admin-auth:${ip}`, Date.now(), 20, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: { password?: string } = {};
  try {
    body = (await request.json()) as { password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const candidate = typeof body.password === "string" ? body.password : "";
  if (!verifyAdminPassword(candidate)) {
    return NextResponse.json(
      { error: "Incorrect organizer password." },
      { status: 401 }
    );
  }

  await setAdminSessionCookie();
  return NextResponse.json({ authenticated: true });
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ authenticated: false });
}
