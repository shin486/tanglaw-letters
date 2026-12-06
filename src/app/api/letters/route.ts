import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { letters } from "@/db/schema";
import { constantTimeEqual, encryptLetterBody } from "@/lib/crypto";
import { computeDeliverAtUtc, formatDisplayDate } from "@/lib/dates";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { createLetterSchema } from "@/lib/validation";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`letters:${ip}`);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many submissions from this network. Please wait a moment before sending another letter.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = createLetterSchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Please review your letter fields and try again.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  const configuredPasscode = process.env.EVENT_PASSCODE?.trim();
  if (configuredPasscode) {
    if (!constantTimeEqual(parsed.data.passcode, configuredPasscode)) {
      return NextResponse.json(
        {
          error: "Incorrect event passcode. Please ask a JPIA officer for the code.",
          fieldErrors: { passcode: "Incorrect event passcode." },
        },
        { status: 403 }
      );
    }
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error ?? "Human verification failed." },
      { status: 400 }
    );
  }

  try {
    const encrypted = encryptLetterBody(parsed.data.body);
    const deliverAt = computeDeliverAtUtc(parsed.data.deliverDate);
    const db = getDb();

    const [created] = await db
      .insert(letters)
      .values({
        senderName: parsed.data.senderName,
        recipientEmail: parsed.data.recipientEmail,
        subject: parsed.data.subject,
        bodyCiphertext: encrypted.ciphertext,
        bodyIv: encrypted.iv,
        bodyAuthTag: encrypted.authTag,
        keyVersion: encrypted.keyVersion,
        deliverDate: parsed.data.deliverDate,
        deliverAt,
        status: "scheduled",
      })
      .returning({ id: letters.id });

    return NextResponse.json(
      {
        id: created.id,
        recipientEmail: parsed.data.recipientEmail,
        deliverDate: parsed.data.deliverDate,
        deliverDateDisplay: formatDisplayDate(parsed.data.deliverDate),
        deliverTimeDisplay: "8:00 AM PHT",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Tanglaw II] Failed to save letter:", err);
    return NextResponse.json(
      {
        error:
          "Could not save your letter right now. Please try again in a moment.",
      },
      { status: 500 }
    );
  }
}
