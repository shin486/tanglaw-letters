import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { dispatchDueLetters } from "@/lib/dispatcher";

export const maxDuration = 300;

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await dispatchDueLetters();
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    console.error("[Tanglaw II] Admin manual dispatch failed:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Dispatch failed",
      },
      { status: 500 }
    );
  }
}
