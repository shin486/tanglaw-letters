# Tanglaw II — Future Letter Web App

A **$0-stack** event web application built for **Tanglaw II** (*"Grounded in Grace, Aligned in Time"*) by the **Junior Philippine Institute of Accountants — De La Salle Lipa Local Chapter (JPIA DLSL / KAIROS JPIA)** for **January 23–24, 2027**.

Attendees scan a QR code (or use a booth tablet), write a letter to their future self or someone special, manually double-check their email address and delivery date on a confirmation modal, and seal it for delivery at **8:00 AM PHT (`Asia/Manila`)** on their chosen date.

---

## Features

- **Frictionless Letter Composer (`/`)**:
  - Recipient Email + Confirm Email + Gmail typo fixer (*"Did you mean `gmail.com`?"*) + `@dlsl.edu.ph` personal-Gmail tip.
  - Reflection prompt helper, warm lantern-parchment editor, live word/char counter.
  - Quick date presets (`6 Months`, `1 Year — Tanglaw Anniversary`, `2 Years`, `5 Years`, `10 Years`) + free custom date picker (up to 10 years max).
  - Mandatory manual double-check confirmation modal (**"Release My Lantern"**).
  - Booth tablet **Kiosk Mode** via `/?kiosk=1` (auto-resets 15s after sealing).
- **Local QR Code Studio (`/qr`)**:
  - Zero-cost browser-generated QR codes (`qrcode`), unlimited scans, never expires.
  - Export **1200×1200 PNG**, **Vector SVG** (for JPIA pubmat designers), or a **Tanglaw II Printable QR Poster PNG**, plus **Full-Screen Stage / Projector Mode**.
- **Privacy-Safe Organizer Admin (`/admin`)**:
  - View total count, delivery-date breakdown, and delivery status without ever seeing encrypted letter contents.
  - Fix mistyped recipient emails before delivery or re-queue failed rows.
- **Crash-Safe Long-Horizon Scheduler**:
  - Letters are stored encrypted (`AES-256-GCM`) in **Neon PostgreSQL** and claimed atomically via `FOR UPDATE SKIP LOCKED`.
  - Swappable `$0` mailer (`gmail` SMTP via Nodemailer, `brevo`, `resend`, or `console`).

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Copy environment template and generate secrets:**
   ```bash
   cp .env.example .env.local
   openssl rand -hex 32   # paste into LETTER_ENCRYPTION_KEY
   openssl rand -hex 24   # paste into CRON_SECRET
   ```

3. **Start PostgreSQL (local Docker or Neon):**
   ```bash
   docker compose up -d
   npm run db:push
   ```
   *(Or paste `sql/init.sql` directly into the Neon SQL Editor.)*

4. **Run locally:**
   ```bash
   npm run dev
   ```
   - Composer: `http://localhost:3000`
   - Kiosk Mode: `http://localhost:3000/?kiosk=1`
   - QR Studio: `http://localhost:3000/qr`
   - Admin Dashboard: `http://localhost:3000/admin`

5. **Run unit tests, type-check & build:**
   ```bash
   npm test
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

---

## $0 Production Deployment Guide (Vercel + Neon + Gmail SMTP)

### 1. Database — Neon PostgreSQL ($0)
1. Create a free Neon project (`ap-southeast-1` Singapore region is closest to Manila).
2. Copy the pooled connection string (`?sslmode=require`) to `DATABASE_URL`.
3. Run `npm run db:push` once (or execute `sql/init.sql` in the Neon SQL Editor).

### 2. Email — Gmail SMTP App Password ($0, up to 500 emails/day)
1. Use an active event `@gmail.com` account with **2-Step Verification** enabled.
2. Create a Google **App Password** (16 characters) for Mail.
3. Set in Vercel Environment Variables:
   - `MAIL_PROVIDER="gmail"`
   - `GMAIL_USER="your-event-account@gmail.com"`
   - `GMAIL_APP_PASSWORD="xxxx xxxx xxxx xxxx"`
   - `MAIL_FROM_NAME="Tanglaw II — JPIA DLSL"`
   - `MAIL_FROM_EMAIL="your-event-account@gmail.com"`
4. **Important:** Sign into that Gmail account at least once a year so Google's 2-year inactivity policy never deletes it, and do not change the Gmail password without updating `GMAIL_APP_PASSWORD`.

*(If JPIA later connects a custom domain, you can switch `MAIL_PROVIDER` to `brevo` or `resend` with zero code changes.)*

### 3. Hosting & Cron — Vercel Hobby ($0)
1. Deploy to Vercel (connect GitHub repo or `vercel --prod`).
2. Add all required environment variables in Vercel Project Settings (`DATABASE_URL`, `LETTER_ENCRYPTION_KEY`, `CRON_SECRET`, `ADMIN_PASSWORD`, `MAIL_PROVIDER`, Gmail vars, `NEXT_PUBLIC_APP_URL`).
3. `vercel.json` automatically configures Vercel Daily Cron to invoke `GET /api/cron/dispatch` at `0 0 * * *` UTC (**8:00 AM PHT / `Asia/Manila`**) using `Authorization: Bearer $CRON_SECRET`.

---

## Pre-Event Dry Run Checklist (Before Jan 23–24, 2027)

1. Submit a test letter via the live URL and verify it appears in `/admin`.
2. In Neon SQL Editor, temporarily set that test row's `deliver_at = NOW() - INTERVAL '1 minute'`.
3. Click **Run Due Dispatch Now** in `/admin` (or let the 8:00 AM PHT cron run) and confirm inbox placement in Gmail (check Primary, Promotions, and Spam).
4. Delete the test row in Neon SQL Editor before Jan 23, 2027.
5. Lock the live URL, download the final PNG/SVG QR from `/qr`, and test-scan printed pubmats on both iOS and Android cameras.
