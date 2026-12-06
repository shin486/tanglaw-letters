export interface RenderLetterEmailParams {
  subject: string;
  senderName: string | null;
  body: string;
  writtenDateDisplay: string;
  deliverDateDisplay: string;
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatBodyHtml(plaintext: string): string {
  const escaped = escapeHtml(plaintext.trim());
  return escaped
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px 0;line-height:1.75;color:#2A1A36;font-size:16px;">${paragraph.replaceAll(
          "\n",
          "<br />"
        )}</p>`
    )
    .join("");
}

export function renderTanglawLetterEmail(params: RenderLetterEmailParams): {
  html: string;
  text: string;
} {
  const eventName = process.env.NEXT_PUBLIC_EVENT_NAME?.trim() || "Tanglaw II";
  const tagline =
    process.env.NEXT_PUBLIC_EVENT_TAGLINE?.trim() ||
    "Grounded in Grace, Aligned in Time";

  const safeEventName = escapeHtml(eventName);
  const safeTagline = escapeHtml(tagline);
  const safeSubject = escapeHtml(params.subject);
  const safeWritten = escapeHtml(params.writtenDateDisplay);
  const safeDeliver = escapeHtml(params.deliverDateDisplay);
  const safeSender = params.senderName ? escapeHtml(params.senderName) : null;

  const senderBadgeHtml = safeSender
    ? `<p style="margin:0 0 18px 0;font-size:13px;color:#6E4B80;letter-spacing:0.04em;text-transform:uppercase;">From: <strong style="color:#2A1A36;">${safeSender}</strong></p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#1E1130;font-family:Georgia,'Times New Roman',serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#1E1130;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#221336;border:1px solid #C8922A;border-radius:16px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:36px 28px 26px 28px;background-color:#26143E;border-bottom:2px solid #E8C15A;">
                <div style="font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#E8C15A;font-family:Arial,Helvetica,sans-serif;margin-bottom:8px;">
                  JPIA — De La Salle Lipa Local Chapter
                </div>
                <h1 style="margin:0;font-size:32px;line-height:1.15;color:#F7DC88;font-weight:700;letter-spacing:0.05em;">
                  ${safeEventName}
                </h1>
                <p style="margin:8px 0 0 0;font-size:16px;font-style:italic;color:#EAD7A1;">
                  ${safeTagline}
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:28px 24px 12px 24px;background-color:#221336;">
                <p style="margin:0 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#E6D7F2;text-align:center;">
                  A lantern letter written on <strong style="color:#F7DC88;">${safeWritten}</strong> has arrived on <strong style="color:#F7DC88;">${safeDeliver}</strong>.
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FDF8EC;border:1px solid #E8C15A;border-radius:12px;">
                  <tr>
                    <td style="padding:28px 26px 24px 26px;">
                      <h2 style="margin:0 0 12px 0;font-size:20px;line-height:1.35;color:#2A1A36;border-bottom:1px solid #E6D8B8;padding-bottom:12px;">
                        ${safeSubject}
                      </h2>
                      ${senderBadgeHtml}
                      ${formatBodyHtml(params.body)}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td align="center" style="padding:22px 28px 30px 28px;background-color:#221336;font-family:Arial,Helvetica,sans-serif;">
                <p style="margin:0 0 8px 0;font-size:12px;color:#D4C1E6;line-height:1.5;">
                  Delivered by the <strong style="color:#F7DC88;">${safeEventName} Lantern Archive</strong><br />
                  Junior Philippine Institute of Accountants — De La Salle Lipa Local Chapter (KAIROS JPIA)
                </p>
                <p style="margin:0;font-size:11px;color:#B8A1CF;line-height:1.6;">
                  FB: /JPIADELASALLELIPA &nbsp;&bull;&nbsp; IG: @kairosjpia &nbsp;&bull;&nbsp; TikTok: @kairos.jpia &nbsp;&bull;&nbsp; YT: /JPIADLSL-OFFICIAL
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const senderLine = params.senderName ? `From: ${params.senderName}\n` : "";
  const text = [
    `${eventName} — ${tagline}`,
    `JPIA — De La Salle Lipa Local Chapter (KAIROS JPIA)`,
    "------------------------------------------------------------",
    `Written on: ${params.writtenDateDisplay}`,
    `Delivered on: ${params.deliverDateDisplay}`,
    `Subject: ${params.subject}`,
    senderLine.trimEnd(),
    "",
    params.body.trim(),
    "",
    "------------------------------------------------------------",
    `Delivered by the ${eventName} Lantern Archive`,
    "FB: /JPIADELASALLELIPA | IG: @kairosjpia | TikTok: @kairos.jpia | YT: /JPIADLSL-OFFICIAL",
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n");

  return { html, text };
}
