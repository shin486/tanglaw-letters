# Tanglaw II — Future Letter Web App

**Tagline:** *Grounded in Grace, Aligned in Time*  
**Host:** Junior Philippine Institute of Accountants — De La Salle Lipa Local Chapter (`JPIA DLSL` / `KAIROS JPIA`)  
**Event Dates:** January 23–24, 2027  
**Production URL:** `https://tanglaw-letters.vercel.app`

## Product Truth
- **Audience & Scene:** Student delegates scanning a QR code on phones or writing at a shared booth tablet (`/?kiosk=1`) during Tanglaw II.
- **Core Job:** Compose a letter to your future self or someone dear, double-check recipient email and delivery date (1 day to 10 years ahead, delivered at 8:00 AM PHT / `Asia/Manila`), and seal it securely.
- **Privacy Guarantee:** Letter bodies are encrypted at rest using AES-256-GCM (`LETTER_ENCRYPTION_KEY`) in Neon PostgreSQL (`ap-southeast-1`) and never decrypted or exposed in Organizer Admin (`/admin`).
- **Organizer Surfaces:**
  - `/` (`/?kiosk=1`) — Composer, manual double-check sealing modal, and Lantern Release confirmation.
  - `/qr` — Local browser-generated QR Code Studio (PNG, SVG, printable Tanglaw II poster PNG, and full-screen projector display).
  - `/admin` — Password-protected metadata-only dashboard (counts, schedule breakdown, typo fixes, manual dispatch).
- **$0 Stack:** Next.js App Router (TypeScript) + Vanilla CSS Modules, Neon PostgreSQL (`pg` + Drizzle ORM), Gmail SMTP App Password (`nodemailer`), and Vercel Hobby (`sin1`) + Vercel Schedules (`0 8-11 * * *` `Asia/Manila`).
