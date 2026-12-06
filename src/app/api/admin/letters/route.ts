import { NextRequest, NextResponse } from "next/server";
import { getPgPool } from "@/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getMailProvider } from "@/lib/mailer";
import { adminUpdateLetterSchema } from "@/lib/validation";

interface StatusCountRow {
  status: string;
  count: number;
}

interface ByDateRow {
  deliver_date: string;
  count: number;
  scheduled_count: number;
  sent_count: number;
  failed_count: number;
}

interface AdminLetterRow {
  id: string;
  sender_name: string | null;
  recipient_email: string;
  subject: string;
  deliver_date: string;
  deliver_at: string;
  status: string;
  retry_count: number;
  sent_at: string | null;
  created_at: string;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const pool = getPgPool();

    const [statusRes, byDateRes, lettersRes] = await Promise.all([
      pool.query<StatusCountRow>(
        `SELECT status, COUNT(*)::int AS count FROM letters GROUP BY status`
      ),
      pool.query<ByDateRow>(
        `
          SELECT
            deliver_date::text AS deliver_date,
            COUNT(*)::int AS count,
            SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END)::int AS scheduled_count,
            SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END)::int AS sent_count,
            SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)::int AS failed_count
          FROM letters
          GROUP BY deliver_date
          ORDER BY deliver_date ASC
          LIMIT 60
        `
      ),
      pool.query<AdminLetterRow>(
        `
          SELECT
            id,
            sender_name,
            recipient_email,
            subject,
            deliver_date::text AS deliver_date,
            deliver_at,
            status,
            retry_count,
            sent_at,
            created_at
          FROM letters
          ORDER BY created_at DESC
          LIMIT 200
        `
      ),
    ]);

    const counts = {
      total: 0,
      scheduled: 0,
      processing: 0,
      sent: 0,
      failed: 0,
    };

    for (const row of statusRes.rows) {
      const n = Number(row.count);
      counts.total += n;
      if (row.status === "scheduled") counts.scheduled = n;
      else if (row.status === "processing") counts.processing = n;
      else if (row.status === "sent") counts.sent = n;
      else if (row.status === "failed") counts.failed = n;
    }

    return NextResponse.json({
      counts,
      byDate: byDateRes.rows,
      letters: lettersRes.rows,
      mailProvider: getMailProvider(),
    });
  } catch (err) {
    console.error("[Tanglaw II] Admin GET letters error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load admin metrics.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = adminUpdateLetterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid update payload.",
      },
      { status: 400 }
    );
  }

  try {
    const pool = getPgPool();
    const existingRes = await pool.query<{ id: string; status: string }>(
      `SELECT id, status FROM letters WHERE id = $1::uuid`,
      [parsed.data.id]
    );

    if (existingRes.rows.length === 0) {
      return NextResponse.json({ error: "Letter not found." }, { status: 404 });
    }

    const existing = existingRes.rows[0];
    if (existing.status === "sent") {
      return NextResponse.json(
        { error: "Letters that have already been delivered cannot be edited." },
        { status: 409 }
      );
    }

    const shouldRequeue =
      Boolean(parsed.data.resetToScheduled) && existing.status === "failed";

    const updateRes = await pool.query<AdminLetterRow>(
      `
        UPDATE letters
        SET
          recipient_email = $2,
          status = CASE WHEN $3::boolean THEN 'scheduled' ELSE status END,
          retry_count = CASE WHEN $3::boolean THEN 0 ELSE retry_count END,
          next_retry_at = CASE WHEN $3::boolean THEN NULL ELSE next_retry_at END,
          updated_at = NOW()
        WHERE id = $1::uuid
        RETURNING
          id,
          sender_name,
          recipient_email,
          subject,
          deliver_date::text AS deliver_date,
          deliver_at,
          status,
          retry_count,
          sent_at,
          created_at
      `,
      [parsed.data.id, parsed.data.recipientEmail, shouldRequeue]
    );

    return NextResponse.json({ ok: true, letter: updateRes.rows[0] });
  } catch (err) {
    console.error("[Tanglaw II] Admin PATCH letter error:", err);
    return NextResponse.json(
      { error: "Could not update letter record." },
      { status: 500 }
    );
  }
}
