import { NextResponse } from "next/server";
import { getPgPool } from "@/db";
import { getMailProvider } from "@/lib/mailer";

export async function GET() {
  try {
    const pool = getPgPool();
    await pool.query("SELECT 1");
    return NextResponse.json({
      ok: true,
      db: "connected",
      mailProvider: getMailProvider(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Database connection failed";
    return NextResponse.json(
      {
        ok: false,
        db: "disconnected",
        error: message,
      },
      { status: 503 }
    );
  }
}
