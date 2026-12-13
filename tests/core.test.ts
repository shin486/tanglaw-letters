import assert from "node:assert/strict";
import test from "node:test";
import { decryptLetterBody, encryptLetterBody } from "@/lib/crypto";
import {
  addMonthsToDateString,
  computeDeliverAtUtc,
  formatDisplayDate,
  formatElapsedTime,
  formatTimeHorizon,
  getConfiguredMaxYears,
  getManilaTodayString,
  isValidDateString,
} from "@/lib/dates";
import { dispatchDueLetters, type PoolLike } from "@/lib/dispatcher";
import {
  isSchoolEmail,
  suggestCorrectedEmail,
  suggestEmailDomain,
} from "@/lib/email-guards";
import { escapeHtml, renderTanglawLetterEmail } from "@/lib/email-template";
import { buildCreateLetterSchema, DEFAULT_LETTER_SUBJECT } from "@/lib/validation";

test("crypto: AES-256-GCM encrypt/decrypt roundtrip and tamper rejection", () => {
  process.env.LETTER_ENCRYPTION_KEY =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  const message = "Dear Future Self,\nStay grounded in grace at Tanglaw II!";
  const encrypted = encryptLetterBody(message);

  assert.equal(encrypted.keyVersion, 1);
  assert.notEqual(encrypted.ciphertext, message);

  const decrypted = decryptLetterBody(encrypted);
  assert.equal(decrypted, message);

  // Tampering with ciphertext must fail authentication tag verification
  const tamperedBuf = Buffer.from(encrypted.ciphertext, "base64");
  tamperedBuf[0] ^= 0xff;
  assert.throws(() =>
    decryptLetterBody({
      ...encrypted,
      ciphertext: tamperedBuf.toString("base64"),
    })
  );
});

test("dates: Asia/Manila 8:00 AM PHT UTC mapping, invalid dates, and month clamping", () => {
  // 2027-01-23 16:30 UTC is 2027-01-24 00:30 PHT (UTC+8)
  assert.equal(
    getManilaTodayString(new Date("2027-01-23T16:30:00.000Z")),
    "2027-01-24"
  );

  // 8:00 AM PHT on 2028-01-23 == 2028-01-23T00:00:00.000Z
  const deliverAt = computeDeliverAtUtc("2028-01-23");
  assert.equal(deliverAt.toISOString(), "2028-01-23T00:00:00.000Z");
  assert.equal(formatDisplayDate("2028-01-23"), "January 23, 2028");

  // Impossible calendar dates rejected
  assert.equal(isValidDateString("2027-02-30"), false);
  assert.equal(isValidDateString("2027-02-29"), false);
  assert.equal(isValidDateString("2028-02-29"), true);
  assert.throws(() => computeDeliverAtUtc("2027-02-30"));

  // Month-end clamping
  assert.equal(addMonthsToDateString("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonthsToDateString("2024-02-29", 12), "2025-02-28");
});

test("dates: formatTimeHorizon produces natural human distance labels", () => {
  assert.equal(formatTimeHorizon("2026-12-14", "2026-12-13"), "tomorrow");
  assert.equal(
    formatTimeHorizon("2026-12-25", "2026-12-13"),
    "12 days from today"
  );
  assert.equal(
    formatTimeHorizon("2027-06-13", "2026-12-13"),
    "6 months from today"
  );
  assert.equal(
    formatTimeHorizon("2027-12-13", "2026-12-13"),
    "1 year from today"
  );
  assert.equal(
    formatTimeHorizon("2028-03-13", "2026-12-13"),
    "1 year, 3 months from today"
  );
  assert.equal(
    formatTimeHorizon("2036-12-13", "2026-12-13"),
    "10 years from today"
  );
  // Month-end clamping boundary
  assert.equal(
    formatTimeHorizon("2027-02-28", "2027-01-31"),
    "1 month from today"
  );
});

test("dates: formatElapsedTime produces natural past-tense release labels", () => {
  assert.equal(formatElapsedTime("2026-12-13", "2026-12-14"), "yesterday");
  assert.equal(formatElapsedTime("2026-12-06", "2026-12-13"), "7 days ago");
  assert.equal(formatElapsedTime("2026-06-13", "2026-12-13"), "6 months ago");
  assert.equal(formatElapsedTime("2026-12-13", "2027-12-13"), "1 year ago");
  assert.equal(
    formatElapsedTime("2026-12-13", "2028-01-23"),
    "1 year and 1 month ago"
  );
  assert.equal(formatElapsedTime("2026-12-13", "2031-12-13"), "5 years ago");
  assert.equal(formatElapsedTime("2026-12-13", "2026-12-13"), "");
  assert.equal(formatElapsedTime("invalid-date", "2026-12-13"), "");
});

test("email-guards: Gmail typo suggestions and @dlsl.edu.ph school detection", () => {
  assert.equal(suggestEmailDomain("Juan.DelaCruz@gmial.com"), "gmail.com");
  assert.equal(
    suggestCorrectedEmail("Juan.DelaCruz@gmail.con"),
    "juan.delacruz@gmail.com"
  );
  assert.equal(suggestEmailDomain("juan@gmail.com"), null);

  assert.equal(isSchoolEmail("juan.delacruz@dlsl.edu.ph"), true);
  assert.equal(isSchoolEmail("student@up.edu.ph"), true);
  assert.equal(isSchoolEmail("juan@gmail.com"), false);
});

test("validation: rejects mismatched emails, unconfirmed modal, past dates; accepts valid letter", () => {
  const refNow = new Date("2027-01-23T04:00:00.000Z"); // 2027-01-23 12:00 PHT
  const schema = buildCreateLetterSchema(refNow);

  const mismatched = schema.safeParse({
    recipientEmail: "alex@gmail.com",
    confirmEmail: "alx@gmail.com",
    body: "A hopeful note for next year.",
    deliverDate: "2028-01-23",
    manualConfirmed: true,
  });
  assert.equal(mismatched.success, false);

  const unconfirmed = schema.safeParse({
    recipientEmail: "alex@gmail.com",
    confirmEmail: "alex@gmail.com",
    body: "A hopeful note for next year.",
    deliverDate: "2028-01-23",
    manualConfirmed: false,
  });
  assert.equal(unconfirmed.success, false);

  const pastDate = schema.safeParse({
    recipientEmail: "alex@gmail.com",
    confirmEmail: "alex@gmail.com",
    body: "A hopeful note for next year.",
    deliverDate: "2027-01-23", // must be >= 2027-01-24
    manualConfirmed: true,
  });
  assert.equal(pastDate.success, false);

  const valid = schema.safeParse({
    recipientEmail: "  Alex@GMAIL.com ",
    confirmEmail: "alex@gmail.com",
    senderName: "  Present Alex ",
    subject: "",
    body: "  Dear future me, stay grounded in grace!  ",
    deliverDate: "2028-01-23",
    manualConfirmed: true,
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.recipientEmail, "alex@gmail.com");
    assert.equal(valid.data.senderName, "Present Alex");
    assert.equal(valid.data.subject, DEFAULT_LETTER_SUBJECT);
  }
});

test("validation: enforces 10-year max delivery horizon and clamps oversized env config", () => {
  const previousMaxYears = process.env.NEXT_PUBLIC_MAX_DELIVERY_YEARS;
  try {
    delete process.env.NEXT_PUBLIC_MAX_DELIVERY_YEARS;
    assert.equal(getConfiguredMaxYears(), 10);

    process.env.NEXT_PUBLIC_MAX_DELIVERY_YEARS = "25";
    assert.equal(getConfiguredMaxYears(), 10);

    const refNow = new Date("2027-01-23T04:00:00.000Z"); // 2027-01-23 12:00 PHT
    const schema = buildCreateLetterSchema(refNow);

    const exactTenYears = schema.safeParse({
      recipientEmail: "alex@gmail.com",
      confirmEmail: "alex@gmail.com",
      body: "Ten years from Tanglaw II!",
      deliverDate: "2037-01-23",
      manualConfirmed: true,
    });
    assert.equal(exactTenYears.success, true);

    const overTenYears = schema.safeParse({
      recipientEmail: "alex@gmail.com",
      confirmEmail: "alex@gmail.com",
      body: "Too far into the future.",
      deliverDate: "2037-01-24",
      manualConfirmed: true,
    });
    assert.equal(overTenYears.success, false);
  } finally {
    if (previousMaxYears === undefined) {
      delete process.env.NEXT_PUBLIC_MAX_DELIVERY_YEARS;
    } else {
      process.env.NEXT_PUBLIC_MAX_DELIVERY_YEARS = previousMaxYears;
    }
  }
});

test("email-template: escapes HTML and preserves line breaks safely", () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");

  const rendered = renderTanglawLetterEmail({
    subject: 'Test <img src=x onerror="bad">',
    senderName: "<b>Juan</b>",
    body: "Hello <script>evil()</script>\n\nSecond paragraph.",
    writtenDateDisplay: "January 23, 2027",
    deliverDateDisplay: "January 23, 2028",
    elapsedDisplay: "1 year ago",
  });

  assert.equal(rendered.html.includes("<script>"), false);
  assert.equal(rendered.html.includes("&lt;script&gt;evil()&lt;/script&gt;"), true);
  assert.equal(rendered.html.includes("Second paragraph."), true);
  assert.equal(rendered.html.includes("tanglaw-email-banner.png"), true);
  assert.equal(rendered.html.includes("tanglaw-email-seal.png"), false);
  assert.equal(rendered.html.includes("&#10022;"), true);
  assert.equal(rendered.html.includes("1 year ago"), true);
  assert.equal(rendered.html.includes("Sealed"), true);
  assert.equal(rendered.html.includes("Delivered"), true);
  assert.equal(rendered.text.includes("Second paragraph."), true);
  assert.equal(rendered.text.includes("A lantern you released 1 year ago has arrived."), true);
});

interface FakeLetterRecord {
  id: string;
  sender_name: string | null;
  recipient_email: string;
  subject: string;
  body_ciphertext: string;
  body_iv: string;
  body_auth_tag: string;
  deliver_date: string;
  deliver_at: string;
  status: "scheduled" | "processing" | "sent" | "failed";
  retry_count: number;
  next_retry_at: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

function makeFakePool(initialRows: FakeLetterRecord[]) {
  const rows = [...initialRows];
  const logs: Array<{ letterId: string; status: string; errorMessage?: string }> = [];

  const execQuery = async <T = Record<string, unknown>>(
    text: string,
    values: unknown[] = []
  ): Promise<{ rows: T[]; rowCount: number | null }> => {
    const sql = text.replace(/\s+/g, " ").trim();

    if (sql.startsWith("BEGIN") || sql.startsWith("COMMIT") || sql.startsWith("ROLLBACK")) {
      return { rows: [] as T[], rowCount: 0 };
    }

    if (sql.includes("WHERE status = 'processing' AND updated_at <")) {
      const cutoff = new Date(String(values[0])).getTime();
      const nowIso = String(values[1]);
      const maxAttempts = Number(values[2]);
      const recovered: Array<{ id: string }> = [];
      for (const r of rows) {
        if (r.status === "processing" && new Date(r.updated_at).getTime() < cutoff) {
          r.retry_count += 1;
          r.status = r.retry_count < maxAttempts ? "scheduled" : "failed";
          r.next_retry_at = r.status === "scheduled" ? nowIso : null;
          r.updated_at = nowIso;
          recovered.push({ id: r.id });
        }
      }
      return { rows: recovered as unknown as T[], rowCount: recovered.length };
    }

    if (sql.includes("WITH due AS")) {
      const nowMs = new Date(String(values[0])).getTime();
      const limit = Number(values[1]);
      const due = rows
        .filter(
          (r) =>
            r.status === "scheduled" &&
            new Date(r.deliver_at).getTime() <= nowMs &&
            (r.next_retry_at === null ||
              new Date(r.next_retry_at).getTime() <= nowMs)
        )
        .slice(0, limit);
      for (const r of due) {
        r.status = "processing";
        r.updated_at = String(values[0]);
      }
      return { rows: due.map((r) => ({ ...r })) as unknown as T[], rowCount: due.length };
    }

    if (sql.startsWith("UPDATE letters SET status = 'sent'")) {
      const id = String(values[0]);
      const sentIso = String(values[1]);
      const target = rows.find((r) => r.id === id);
      if (target) {
        target.status = "sent";
        target.sent_at = sentIso;
        target.next_retry_at = null;
        target.updated_at = sentIso;
      }
      return { rows: [] as T[], rowCount: target ? 1 : 0 };
    }

    if (sql.startsWith("UPDATE letters SET status = 'failed'")) {
      const id = String(values[0]);
      const target = rows.find((r) => r.id === id);
      if (target) {
        target.status = "failed";
        target.retry_count = Number(values[1]);
        target.next_retry_at = null;
        target.updated_at = String(values[2]);
      }
      return { rows: [] as T[], rowCount: target ? 1 : 0 };
    }

    if (sql.startsWith("UPDATE letters SET status = 'scheduled'")) {
      const id = String(values[0]);
      const target = rows.find((r) => r.id === id);
      if (target) {
        target.status = "scheduled";
        target.retry_count = Number(values[1]);
        target.next_retry_at = String(values[2]);
        target.updated_at = String(values[3]);
      }
      return { rows: [] as T[], rowCount: target ? 1 : 0 };
    }

    if (sql.startsWith("INSERT INTO delivery_logs")) {
      logs.push({
        letterId: String(values[0]),
        status: String(values[2] === "sent" ? "sent" : values[2]),
        errorMessage: values[3] ? String(values[3]) : undefined,
      });
      return { rows: [] as T[], rowCount: 1 };
    }

    if (sql.startsWith("SELECT COUNT(*)::int AS count FROM letters")) {
      const nowMs = new Date(String(values[0])).getTime();
      const count = rows.filter(
        (r) =>
          r.status === "scheduled" &&
          new Date(r.deliver_at).getTime() <= nowMs &&
          (r.next_retry_at === null || new Date(r.next_retry_at).getTime() <= nowMs)
      ).length;
      return { rows: [{ count }] as unknown as T[], rowCount: 1 };
    }

    throw new Error(`Unexpected SQL in mock pool: ${sql}`);
  };

  const pool: PoolLike = {
    query: execQuery,
    connect: async () => ({
      query: execQuery,
      release: () => {},
    }),
  };

  return { pool, rows, logs };
}

test("dispatcher: claims due letters, decrypts, sends, retries on transient errors, and fails at max attempts", async () => {
  process.env.LETTER_ENCRYPTION_KEY =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  const enc1 = encryptLetterBody("Hello 2028 self!");
  const enc2 = encryptLetterBody("Retry me later");
  const enc3 = encryptLetterBody("Permanent failure test");

  const { pool, rows, logs } = makeFakePool([
    {
      id: "11111111-1111-4111-8111-111111111111",
      sender_name: "Past Me",
      recipient_email: "ok@gmail.com",
      subject: "Success Test",
      body_ciphertext: enc1.ciphertext,
      body_iv: enc1.iv,
      body_auth_tag: enc1.authTag,
      deliver_date: "2028-01-23",
      deliver_at: "2028-01-23T00:00:00.000Z",
      status: "scheduled",
      retry_count: 0,
      next_retry_at: null,
      sent_at: null,
      created_at: "2027-01-23T05:00:00.000Z",
      updated_at: "2027-01-23T05:00:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      sender_name: null,
      recipient_email: "retry@gmail.com",
      subject: "Retry Test",
      body_ciphertext: enc2.ciphertext,
      body_iv: enc2.iv,
      body_auth_tag: enc2.authTag,
      deliver_date: "2028-01-23",
      deliver_at: "2028-01-23T00:00:00.000Z",
      status: "scheduled",
      retry_count: 0,
      next_retry_at: null,
      sent_at: null,
      created_at: "2027-01-23T05:00:00.000Z",
      updated_at: "2027-01-23T05:00:00.000Z",
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      sender_name: null,
      recipient_email: "fail@gmail.com",
      subject: "Permanent Fail Test",
      body_ciphertext: enc3.ciphertext,
      body_iv: enc3.iv,
      body_auth_tag: enc3.authTag,
      deliver_date: "2028-01-23",
      deliver_at: "2028-01-23T00:00:00.000Z",
      status: "scheduled",
      retry_count: 4,
      next_retry_at: null,
      sent_at: null,
      created_at: "2027-01-23T05:00:00.000Z",
      updated_at: "2027-01-23T05:00:00.000Z",
    },
  ]);

  const sentBodies: string[] = [];
  const summary = await dispatchDueLetters({
    now: new Date("2028-01-23T00:05:00.000Z"),
    throttleMs: 0,
    pool,
    sendFn: async (input) => {
      if (input.to === "ok@gmail.com") {
        sentBodies.push(input.text);
        return { provider: "console", messageId: "msg-ok" };
      }
      throw new Error("Simulated SMTP temporary error");
    },
  });

  assert.equal(summary.claimed, 3);
  assert.equal(summary.sent, 1);
  assert.equal(summary.retried, 1);
  assert.equal(summary.failed, 1);
  assert.equal(summary.remainingDue, 0);
  assert.equal(sentBodies[0]?.includes("Hello 2028 self!"), true);

  assert.equal(rows[0].status, "sent");
  assert.equal(rows[1].status, "scheduled");
  assert.equal(rows[1].retry_count, 1);
  assert.ok(rows[1].next_retry_at);
  assert.equal(rows[2].status, "failed");
  assert.equal(rows[2].retry_count, 5);
  assert.equal(logs.length, 3);

  // Second immediate run must claim zero (sent, future retry, and failed excluded)
  const secondRun = await dispatchDueLetters({
    now: new Date("2028-01-23T00:06:00.000Z"),
    throttleMs: 0,
    pool,
    sendFn: async () => ({ provider: "console", messageId: "should-not-run" }),
  });
  assert.equal(secondRun.claimed, 0);
  assert.equal(secondRun.sent, 0);
});
