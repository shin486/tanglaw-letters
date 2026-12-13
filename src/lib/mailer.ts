import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";

export type MailProvider = "console" | "gmail" | "resend" | "brevo";

export interface SendLetterEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}

export interface SendLetterEmailResult {
  provider: MailProvider;
  messageId: string;
}

export function getMailProvider(): MailProvider {
  const raw = (process.env.MAIL_PROVIDER ?? "console").trim().toLowerCase();
  if (raw === "gmail" || raw === "resend" || raw === "brevo" || raw === "console") {
    return raw;
  }
  throw new Error(
    `Unsupported MAIL_PROVIDER "${raw}". Use "gmail", "resend", "brevo", or "console".`
  );
}

function getFromHeader(): { name: string; email: string } {
  const name = process.env.MAIL_FROM_NAME?.trim() || "Tanglaw II — JPIA DLSL";
  const email =
    process.env.MAIL_FROM_EMAIL?.trim() ||
    process.env.GMAIL_USER?.trim() ||
    "tanglaw.jpiadlsl@gmail.com";
  return { name, email };
}

async function sendViaGmail(
  input: SendLetterEmailInput
): Promise<SendLetterEmailResult> {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  if (!user || !pass) {
    throw new Error(
      "GMAIL_USER and GMAIL_APP_PASSWORD are required when MAIL_PROVIDER=gmail."
    );
  }

  const from = getFromHeader();
  const entityRefId = input.idempotencyKey || randomUUID();
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  const info = await transporter.sendMail({
    from: `"${from.name.replaceAll('"', "")}" <${user}>`,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
    headers: {
      "X-Entity-Ref-ID": entityRefId,
    },
  });

  return {
    provider: "gmail",
    messageId: info.messageId || `gmail-${Date.now()}`,
  };
}

async function sendViaResend(
  input: SendLetterEmailInput
): Promise<SendLetterEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is required when MAIL_PROVIDER=resend.");
  }

  const from = getFromHeader();
  const entityRefId = input.idempotencyKey || randomUUID();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (input.idempotencyKey) {
    headers["Idempotency-Key"] = input.idempotencyKey;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers,
    body: JSON.stringify({
      from: `${from.name} <${from.email}>`,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
      headers: {
        "X-Entity-Ref-ID": entityRefId,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }

  const data = (await res.json()) as { id?: string };
  return {
    provider: "resend",
    messageId: data.id || `resend-${Date.now()}`,
  };
}

async function sendViaBrevo(
  input: SendLetterEmailInput
): Promise<SendLetterEmailResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("BREVO_API_KEY is required when MAIL_PROVIDER=brevo.");
  }

  const from = getFromHeader();
  const entityRefId = input.idempotencyKey || randomUUID();
  const brevoHeaders: Record<string, string> = {
    "X-Entity-Ref-ID": entityRefId,
  };
  if (input.idempotencyKey) {
    brevoHeaders["X-Idempotency-Key"] = input.idempotencyKey;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: from.name, email: from.email },
      to: [{ email: input.to }],
      subject: input.subject,
      htmlContent: input.html,
      textContent: input.text,
      headers: brevoHeaders,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Brevo HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }

  const data = (await res.json()) as { messageId?: string };
  return {
    provider: "brevo",
    messageId: data.messageId || `brevo-${Date.now()}`,
  };
}

async function sendViaConsole(
  input: SendLetterEmailInput
): Promise<SendLetterEmailResult> {
  const id = `console-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  console.info(
    `[Tanglaw II Mailer:console] id=${id} to=${input.to} subject="${input.subject}" key=${input.idempotencyKey ?? "none"}`
  );
  return { provider: "console", messageId: id };
}

export async function sendLetterEmail(
  input: SendLetterEmailInput
): Promise<SendLetterEmailResult> {
  const provider = getMailProvider();
  switch (provider) {
    case "gmail":
      return sendViaGmail(input);
    case "resend":
      return sendViaResend(input);
    case "brevo":
      return sendViaBrevo(input);
    case "console":
      return sendViaConsole(input);
  }
}

export async function sendOrganizerAlert(
  subject: string,
  message: string
): Promise<void> {
  const alertEmail = process.env.ORGANIZER_ALERT_EMAIL?.trim();
  if (!alertEmail) {
    return;
  }

  try {
    await sendLetterEmail({
      to: alertEmail,
      subject: `[Tanglaw II Alert] ${subject}`,
      html: `<p style="font-family:Georgia,'Times New Roman',serif;line-height:1.6;">${message.replaceAll(
        "\n",
        "<br />"
      )}</p>`,
      text: message,
    });
  } catch (err) {
    console.error("[Tanglaw II] Failed to send organizer alert:", err);
  }
}
