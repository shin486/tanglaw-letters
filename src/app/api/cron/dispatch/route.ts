import { NextRequest, NextResponse } from "next/server";
import { constantTimeEqual } from "@/lib/crypto";
import { dispatchDueLetters } from "@/lib/dispatcher";

export const maxDuration = 300;

async function handleDispatch(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim() ?? "";

  if (!token || !constantTimeEqual(token, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await dispatchDueLetters();
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    console.error("[Tanglaw II] Cron dispatch failed:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Dispatch failed",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleDispatch(request);
}

export async function POST(request: NextRequest) {
  return handleDispatch(request);
}
