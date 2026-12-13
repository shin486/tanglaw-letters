import type { Pool } from "pg";
import { getPgPool } from "@/db";
import { decryptLetterBody } from "./crypto";
import {
  formatDisplayDate,
  formatElapsedTime,
  getManilaTodayString,
} from "./dates";
import { renderTanglawLetterEmail } from "./email-template";
import {
  getMailProvider,
  sendLetterEmail,
  sendOrganizerAlert,
  type SendLetterEmailInput,
  type SendLetterEmailResult,
} from "./mailer";

const BACKOFF_HOURS = [1, 6, 24, 48] as const;
const MAX_ATTEMPTS = 5;
const STALE_LOCK_MINUTES = 15;

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number | null;
}

export interface QueryExecutor {
  query: <T = Record<string, unknown>>(
    text: string,
    values?: unknown[]
  ) => Promise<QueryResult<T>>;
}

export interface PoolLike extends QueryExecutor {
  connect: () => Promise<QueryExecutor & { release: () => void }>;
}

export type SendLetterFn = (
  input: SendLetterEmailInput
) => Promise<SendLetterEmailResult>;

export interface DispatchSummary {
  recoveredStale: number;
  claimed: number;
  sent: number;
  retried: number;
  failed: number;
  remainingDue: number;
}

interface ClaimedLetterRow {
  id: string;
  sender_name: string | null;
  recipient_email: string;
  subject: string;
  body_ciphertext: string;
  body_iv: string;
  body_auth_tag: string;
  deliver_date: string | Date;
  retry_count: number;
  created_at: string | Date;
}

function toIsoDateString(value: string | Date): string {
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  return value.toISOString().slice(0, 10);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function dispatchDueLetters(options?: {
  batchSize?: number;
  throttleMs?: number;
  now?: Date;
  pool?: PoolLike | Pool;
  sendFn?: SendLetterFn;
}): Promise<DispatchSummary> {
  const now = options?.now ?? new Date();
  const nowIso = now.toISOString();
  const batchSize = Math.min(Math.max(1, options?.batchSize ?? 100), 250);
  const provider = getMailProvider();
  const throttleMs =
    options?.throttleMs ?? (provider === "gmail" ? 600 : 0);
  const pool: PoolLike = options?.pool ?? getPgPool();
  const sendFn: SendLetterFn = options?.sendFn ?? sendLetterEmail;

  // 1. Recover stale processing locks older than 15 minutes
  const staleCutoffIso = new Date(
    now.getTime() - STALE_LOCK_MINUTES * 60_000
  ).toISOString();

  const staleRes = await pool.query<{ id: string }>(
    `
      UPDATE letters
      SET
        status = CASE WHEN retry_count + 1 < $3 THEN 'scheduled' ELSE 'failed' END,
        retry_count = retry_count + 1,
        next_retry_at = CASE WHEN retry_count + 1 < $3 THEN $2::timestamptz ELSE NULL END,
        updated_at = $2::timestamptz
      WHERE status = 'processing'
        AND updated_at < $1::timestamptz
      RETURNING id
    `,
    [staleCutoffIso, nowIso, MAX_ATTEMPTS]
  );
  const recoveredStale = staleRes.rowCount ?? staleRes.rows.length;

  // 2. Claim up to batchSize due rows atomically using FOR UPDATE SKIP LOCKED
  const client = await pool.connect();
  let claimedRows: ClaimedLetterRow[] = [];
  try {
    await client.query("BEGIN");
    const claimRes = await client.query<ClaimedLetterRow>(
      `
        WITH due AS (
          SELECT id
          FROM letters
          WHERE status = 'scheduled'
            AND deliver_at <= $1::timestamptz
            AND (next_retry_at IS NULL OR next_retry_at <= $1::timestamptz)
          ORDER BY deliver_at ASC, created_at ASC
          LIMIT $2
          FOR UPDATE SKIP LOCKED
        )
        UPDATE letters
        SET
          status = 'processing',
          updated_at = $1::timestamptz
        FROM due
        WHERE letters.id = due.id
        RETURNING
          letters.id,
          letters.sender_name,
          letters.recipient_email,
          letters.subject,
          letters.body_ciphertext,
          letters.body_iv,
          letters.body_auth_tag,
          letters.deliver_date,
          letters.retry_count,
          letters.created_at
      `,
      [nowIso, batchSize]
    );
    await client.query("COMMIT");
    claimedRows = claimRes.rows;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  let sent = 0;
  let retried = 0;
  let failed = 0;

  // 3. Decrypt, render, throttle, and send each claimed letter
  for (let i = 0; i < claimedRows.length; i++) {
    const row = claimedRows[i];
    if (i > 0 && throttleMs > 0) {
      await sleep(throttleMs);
    }

    try {
      const plaintext = decryptLetterBody({
        ciphertext: row.body_ciphertext,
        iv: row.body_iv,
        authTag: row.body_auth_tag,
      });

      const deliverDateStr = toIsoDateString(row.deliver_date);
      const writtenAtDate =
        row.created_at instanceof Date
          ? row.created_at
          : new Date(row.created_at);
      const writtenDateStr = getManilaTodayString(writtenAtDate);
      const elapsedDisplay = formatElapsedTime(writtenDateStr, deliverDateStr);

      const { html, text } = renderTanglawLetterEmail({
        subject: row.subject,
        senderName: row.sender_name,
        body: plaintext,
        writtenDateDisplay: formatDisplayDate(writtenDateStr),
        deliverDateDisplay: formatDisplayDate(deliverDateStr),
        elapsedDisplay,
      });

      const sendResult = await sendFn({
        to: row.recipient_email,
        subject: row.subject,
        html,
        text,
        idempotencyKey: `letter-${row.id}-v${row.retry_count}`,
      });

      const sentTimeIso = options?.now
        ? now.toISOString()
        : new Date().toISOString();
      await pool.query(
        `
          UPDATE letters
          SET
            status = 'sent',
            sent_at = $2::timestamptz,
            next_retry_at = NULL,
            updated_at = $2::timestamptz
          WHERE id = $1::uuid
        `,
        [row.id, sentTimeIso]
      );

      await pool.query(
        `
          INSERT INTO delivery_logs (letter_id, provider, provider_message_id, status)
          VALUES ($1::uuid, $2, $3, 'sent')
        `,
        [row.id, sendResult.provider, sendResult.messageId]
      );

      sent++;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown delivery error";
      const nextRetryCount = row.retry_count + 1;
      const shouldFailPermanently = nextRetryCount >= MAX_ATTEMPTS;
      const attemptTime = options?.now ?? new Date();
      const attemptIso = attemptTime.toISOString();

      if (shouldFailPermanently) {
        await pool.query(
          `
            UPDATE letters
            SET
              status = 'failed',
              retry_count = $2,
              next_retry_at = NULL,
              updated_at = $3::timestamptz
            WHERE id = $1::uuid
          `,
          [row.id, nextRetryCount, attemptIso]
        );

        await pool.query(
          `
            INSERT INTO delivery_logs (letter_id, provider, status, error_message)
            VALUES ($1::uuid, $2, 'failed', $3)
          `,
          [row.id, provider, errorMessage.slice(0, 1000)]
        );

        await sendOrganizerAlert(
          `Delivery failed permanently for letter ${row.id}`,
          `Letter ID: ${row.id}\nRecipient: ${row.recipient_email}\nAttempts: ${nextRetryCount}\nError: ${errorMessage}`
        );

        failed++;
      } else {
        const backoffIndex = Math.min(
          row.retry_count,
          BACKOFF_HOURS.length - 1
        );
        const backoffHours = BACKOFF_HOURS[backoffIndex];
        const nextRetryIso = new Date(
          attemptTime.getTime() + backoffHours * 3_600_000
        ).toISOString();

        await pool.query(
          `
            UPDATE letters
            SET
              status = 'scheduled',
              retry_count = $2,
              next_retry_at = $3::timestamptz,
              updated_at = $4::timestamptz
            WHERE id = $1::uuid
          `,
          [row.id, nextRetryCount, nextRetryIso, attemptIso]
        );

        await pool.query(
          `
            INSERT INTO delivery_logs (letter_id, provider, status, error_message)
            VALUES ($1::uuid, $2, 'retry_scheduled', $3)
          `,
          [row.id, provider, errorMessage.slice(0, 1000)]
        );

        retried++;
      }
    }
  }

  // 4. Count remaining due rows for visibility (e.g. if > batchSize were due)
  const remainingRes = await pool.query<{ count: number }>(
    `
      SELECT COUNT(*)::int AS count
      FROM letters
      WHERE status = 'scheduled'
        AND deliver_at <= $1::timestamptz
        AND (next_retry_at IS NULL OR next_retry_at <= $1::timestamptz)
    `,
    [nowIso]
  );

  const remainingDue = Number(remainingRes.rows[0]?.count ?? 0);

  return {
    recoveredStale,
    claimed: claimedRows.length,
    sent,
    retried,
    failed,
    remainingDue,
  };
}
