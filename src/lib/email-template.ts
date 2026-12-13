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

/* Twilight & Antique Brass folio palette (mirrors src/app/globals.css) */
const C = {
  skyZenith: "#12091D",
  skyMid: "#1D0F2F",
  paper: "#FAF4E6",
  rule: "#DFD0B0",
  ruleStrong: "#C8AD7A",
  ink: "#23142C",
  inkMuted: "#644D72",
  inkSky: "#F6EEDC",
  inkSkyMuted: "#CBBAD9",
  brass: "#D4A441",
  brassBright: "#F4D684",
  brassDeep: "#8D6319",
} as const;

/* Email-safe editorial serif stack (no web fonts in most mail clients) */
const SERIF = "Georgia,'Times New Roman',Times,serif";

const SOCIAL_LINKS = [
  { label: "Facebook", href: "https://www.facebook.com/JPIADELASALLELIPA" },
  { label: "Instagram", href: "https://www.instagram.com/kairosjpia/" },
  { label: "TikTok", href: "https://www.tiktok.com/@kairos.jpia" },
  { label: "YouTube", href: "https://www.youtube.com/@jpia-dlslofficial8669" },
] as const;

function formatBodyHtml(plaintext: string): string {
  const escaped = escapeHtml(plaintext.trim());
  return escaped
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 18px 0;font-family:${SERIF};font-size:17px;line-height:1.8;color:${C.ink};">${paragraph.replaceAll(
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

  const senderLineHtml = safeSender
    ? `<p style="margin:0 0 20px 0;font-family:${SERIF};font-size:15px;font-style:italic;color:${C.inkMuted};">From ${safeSender}</p>`
    : "";

  const socialLinksHtml = SOCIAL_LINKS.map(
    (link) =>
      `<a href="${link.href}" target="_blank" rel="noopener noreferrer" style="color:${C.brassBright};text-decoration:underline;">${link.label}</a>`
  ).join(`<span style="color:${C.brassDeep};">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>`);

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${C.skyZenith};font-family:${SERIF};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${C.skyZenith};background-image:linear-gradient(180deg,${C.skyZenith} 0%,${C.skyMid} 100%);">
      <tr>
        <td align="center" style="padding:40px 16px 48px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
            <tr>
              <td align="center" style="padding:0 12px 28px 12px;">
                <h1 style="margin:0;font-family:${SERIF};font-size:34px;line-height:1.1;font-weight:700;letter-spacing:0.08em;color:${C.brassBright};">
                  ${safeEventName.toUpperCase()}
                </h1>
                <p style="margin:10px 0 0 0;font-family:${SERIF};font-size:17px;font-style:italic;color:${C.brassBright};">
                  ${safeTagline}
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px auto 0 auto;">
                  <tr><td style="width:120px;height:1px;background-color:${C.brassDeep};font-size:0;line-height:0;">&nbsp;</td></tr>
                </table>
                <p style="margin:20px 0 0 0;font-family:${SERIF};font-size:15px;line-height:1.6;color:${C.inkSkyMuted};">
                  Written on ${safeWritten}. Delivered on ${safeDeliver}.
                </p>
              </td>
            </tr>

            <tr>
              <td style="background-color:${C.paper};border:1px solid ${C.brassDeep};border-radius:4px;padding:6px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.ruleStrong};border-radius:2px;">
                  <tr>
                    <td style="padding:34px 32px 18px 32px;">
                      <h2 style="margin:0 0 6px 0;font-family:${SERIF};font-size:22px;line-height:1.35;font-weight:700;color:${C.ink};">
                        ${safeSubject}
                      </h2>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 22px 0;">
                        <tr><td style="height:1px;background-color:${C.rule};font-size:0;line-height:0;">&nbsp;</td></tr>
                      </table>
                      ${senderLineHtml}
                      ${formatBodyHtml(params.body)}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td align="center" style="padding:30px 12px 0 12px;">
                <p style="margin:0 0 6px 0;font-family:${SERIF};font-size:15px;color:${C.brassBright};">
                  Junior Philippine Institute of Accountants
                </p>
                <p style="margin:0 0 16px 0;font-family:${SERIF};font-size:13px;color:${C.inkSkyMuted};">
                  De La Salle Lipa Local Chapter &middot; KAIROS JPIA
                </p>
                <p style="margin:0;font-family:${SERIF};font-size:13px;line-height:1.8;color:${C.inkSky};">
                  ${socialLinksHtml}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const senderLine = params.senderName ? `From ${params.senderName}` : "";
  const text = [
    `${eventName} — ${tagline}`,
    `Written on ${params.writtenDateDisplay}. Delivered on ${params.deliverDateDisplay}.`,
    "------------------------------------------------------------",
    params.subject,
    senderLine,
    "",
    params.body.trim(),
    "",
    "------------------------------------------------------------",
    "Junior Philippine Institute of Accountants",
    "De La Salle Lipa Local Chapter · KAIROS JPIA",
    ...SOCIAL_LINKS.map((link) => `${link.label}: ${link.href}`),
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n");

  return { html, text };
}
