-- Tanglaw II — Future Letter Web App Schema (Neon / PostgreSQL)
-- Safe to run multiple times in the Neon SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name text,
  recipient_email text NOT NULL,
  subject text NOT NULL,
  body_ciphertext text NOT NULL,
  body_iv text NOT NULL,
  body_auth_tag text NOT NULL,
  key_version smallint NOT NULL DEFAULT 1,
  deliver_date date NOT NULL,
  deliver_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled',
  retry_count smallint NOT NULL DEFAULT 0,
  next_retry_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_letters_due
  ON letters (deliver_at)
  WHERE status = 'scheduled';

CREATE INDEX IF NOT EXISTS idx_letters_stale_processing
  ON letters (updated_at)
  WHERE status = 'processing';

CREATE INDEX IF NOT EXISTS idx_letters_deliver_date
  ON letters (deliver_date);

CREATE TABLE IF NOT EXISTS delivery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  letter_id uuid NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_message_id text,
  status text NOT NULL,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_delivery_logs_letter_id
  ON delivery_logs (letter_id);
