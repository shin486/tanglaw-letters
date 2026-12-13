export interface RenderLetterEmailParams {
  subject: string;
  senderName: string | null;
  body: string;
  writtenDateDisplay: string;
  deliverDateDisplay: string;
  elapsedDisplay?: string;
  assetBaseUrl?: string;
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
  paperPostmark: "#F4EAD3",
  rule: "#DFD0B0",
  ruleStrong: "#C8AD7A",
  ink: "#23142C",
  inkMuted: "#644D72",
  inkSky: "#F6EEDC",
  inkSkyMuted: "#CBBAD9",
  brassBright: "#F4D684",
  brassSoft: "#E8D5A8",
  brassDeep: "#8D6319",
  brassLabel: "#785212",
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
        `<p style="margin:0 0 18px 0;font-family:${SERIF};font-size:16.5px;line-height:1.82;color:${C.ink};">${paragraph.replaceAll(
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
  const assetBase = (
    params.assetBaseUrl?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://tanglaw-letters.vercel.app"
  ).replace(/\/+$/, "");

  const safeEventName = escapeHtml(eventName);
  const safeTagline = escapeHtml(tagline);
  const safeSubject = escapeHtml(params.subject);
  const safeWritten = escapeHtml(params.writtenDateDisplay);
  const safeDeliver = escapeHtml(params.deliverDateDisplay);
  const safeSender = params.senderName ? escapeHtml(params.senderName) : null;
  const trimmedElapsed = params.elapsedDisplay?.trim() || "";
  const safeElapsed = trimmedElapsed ? escapeHtml(trimmedElapsed) : "";
  const isDefaultTitle = eventName.trim().toLowerCase() === "tanglaw ii";

  const preheaderText = safeElapsed
    ? `A lantern you released ${safeElapsed} has arrived from the ${safeEventName} archive.`
    : `A lantern from the ${safeEventName} archive has arrived right on time.`;

  const heroTitleHtml = isDefaultTitle
    ? `<img src="${assetBase}/art/tanglaw-email-banner.png" alt="${safeEventName}" width="600" style="display:block;width:100%;max-width:600px;height:auto;margin:0 auto;border:0;font-family:${SERIF};font-size:32px;font-weight:700;letter-spacing:0.08em;color:${C.brassBright};text-align:center;" />`
    : `<h1 style="margin:12px 0 4px 0;font-family:${SERIF};font-size:34px;line-height:1.1;font-weight:700;letter-spacing:0.08em;color:${C.brassBright};text-align:center;">${safeEventName.toUpperCase()}</h1>`;

  const arrivalLeadHtml = safeElapsed
    ? `A lantern you released <strong style="color:${C.brassBright};font-weight:600;">${safeElapsed}</strong> has arrived.`
    : `A lantern from <strong style="color:${C.brassBright};font-weight:600;">${safeEventName}</strong> has arrived.`;

  const arrivalLeadText = trimmedElapsed
    ? `A lantern you released ${trimmedElapsed} has arrived.`
    : `A lantern from ${eventName} has arrived.`;

  const senderLineHtml = safeSender
    ? `<p style="margin:6px 0 0 0;font-family:${SERIF};font-size:14.5px;font-style:italic;color:${C.inkMuted};">From ${safeSender}</p>`
    : "";

  const socialLinksHtml = SOCIAL_LINKS.map(
    (link) =>
      `<a href="${link.href}" target="_blank" rel="noopener noreferrer" style="color:${C.brassSoft};text-decoration:none;border-bottom:1px solid ${C.brassDeep};padding-bottom:1px;">${link.label}</a>`
  ).join(
    `<span style="color:${C.brassDeep};">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>`
  );

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${C.skyZenith};font-family:${SERIF};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
      ${preheaderText}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${C.skyZenith};background-image:linear-gradient(180deg,${C.skyZenith} 0%,${C.skyMid} 100%);">
      <tr>
        <td align="center" style="padding:18px 14px 48px 14px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
            <tr>
              <td align="center" style="padding:0 0 24px 0;">
                ${heroTitleHtml}
                <p style="margin:8px 12px 0 12px;font-family:${SERIF};font-size:17px;font-style:italic;color:${C.brassBright};text-align:center;">
                  ${safeTagline}
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:18px auto 0 auto;">
                  <tr><td style="width:88px;height:1px;background-color:${C.brassDeep};font-size:0;line-height:0;">&nbsp;</td></tr>
                </table>
                <p style="margin:16px 12px 0 12px;font-family:${SERIF};font-size:15px;line-height:1.6;color:#E6D9F2;text-align:center;">
                  ${arrivalLeadHtml}
                </p>
              </td>
            </tr>

            <tr>
              <td style="background-color:${C.paper};border:1px solid ${C.brassDeep};border-radius:4px;padding:6px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.ruleStrong};border-radius:2px;background-color:${C.paper};">
                  <tr>
                    <td style="background-color:${C.paperPostmark};border-bottom:1px solid ${C.rule};padding:14px 26px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td width="50%" valign="top" align="left" style="padding-right:10px;">
                            <div style="font-family:${SERIF};font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:${C.brassLabel};font-weight:700;">
                              Sealed
                            </div>
                            <div style="margin-top:3px;font-family:${SERIF};font-size:13px;color:${C.ink};font-weight:600;line-height:1.35;">
                              ${safeWritten}
                            </div>
                          </td>
                          <td width="50%" valign="top" align="right" style="padding-left:10px;">
                            <div style="font-family:${SERIF};font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:${C.brassLabel};font-weight:700;">
                              Delivered
                            </div>
                            <div style="margin-top:3px;font-family:${SERIF};font-size:13px;color:${C.ink};font-weight:600;line-height:1.35;">
                              ${safeDeliver}
                            </div>
                            <div style="margin-top:2px;font-family:${SERIF};font-size:11px;color:${C.inkMuted};line-height:1.2;">
                              8:00 AM PHT
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding:30px 28px 10px 28px;">
                      <h2 style="margin:0;font-family:${SERIF};font-size:22px;line-height:1.34;font-weight:700;color:${C.ink};">
                        ${safeSubject}
                      </h2>
                      ${senderLineHtml}
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 24px 0;">
                        <tr><td style="height:1px;background-color:${C.rule};font-size:0;line-height:0;">&nbsp;</td></tr>
                      </table>
                      ${formatBodyHtml(params.body)}
                    </td>
                  </tr>

                  <tr>
                    <td align="center" style="padding:8px 28px 26px 28px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td width="42%" valign="middle">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                              <tr><td style="height:1px;background-color:${C.rule};font-size:0;line-height:0;">&nbsp;</td></tr>
                            </table>
                          </td>
                          <td width="64" align="center" valign="middle" style="padding:0 12px;">
                            <img src="${assetBase}/art/tanglaw-email-seal.png" alt="&#10022;" width="44" height="44" style="display:block;margin:0 auto;border:0;font-family:${SERIF};font-size:18px;color:${C.brassDeep};text-align:center;" />
                          </td>
                          <td width="42%" valign="middle">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                              <tr><td style="height:1px;background-color:${C.rule};font-size:0;line-height:0;">&nbsp;</td></tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:10px 0 0 0;font-family:${SERIF};font-size:12px;font-style:italic;color:${C.brassLabel};text-align:center;">
                        Kept in grace, delivered in time &middot; ${safeEventName} Archive
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td align="center" style="padding:28px 12px 0 12px;">
                <p style="margin:0 0 5px 0;font-family:${SERIF};font-size:15px;color:${C.brassBright};">
                  Junior Philippine Institute of Accountants
                </p>
                <p style="margin:0 0 14px 0;font-family:${SERIF};font-size:12.5px;color:${C.inkSkyMuted};">
                  De La Salle Lipa Local Chapter &middot; KAIROS JPIA
                </p>
                <p style="margin:0;font-family:${SERIF};font-size:12.5px;line-height:1.9;color:${C.brassSoft};">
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
    arrivalLeadText,
    `Sealed: ${params.writtenDateDisplay} | Delivered: ${params.deliverDateDisplay} · 8:00 AM PHT`,
    "------------------------------------------------------------",
    params.subject,
    senderLine,
    "",
    params.body.trim(),
    "",
    "------------------------------------------------------------",
    `Kept in grace, delivered in time · ${eventName} Archive`,
    "Junior Philippine Institute of Accountants",
    "De La Salle Lipa Local Chapter · KAIROS JPIA",
    ...SOCIAL_LINKS.map((link) => `${link.label}: ${link.href}`),
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n");

  return { html, text };
}
