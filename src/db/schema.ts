import { sql } from "drizzle-orm";
import {
  date,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const LETTER_STATUSES = [
  "scheduled",
  "processing",
  "sent",
  "failed",
] as const;

export type LetterStatus = (typeof LETTER_STATUSES)[number];

export const letters = pgTable(
  "letters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    senderName: text("sender_name"),
    recipientEmail: text("recipient_email").notNull(),
    subject: text("subject").notNull(),
    bodyCiphertext: text("body_ciphertext").notNull(),
    bodyIv: text("body_iv").notNull(),
    bodyAuthTag: text("body_auth_tag").notNull(),
    keyVersion: smallint("key_version").notNull().default(1),
    deliverDate: date("deliver_date", { mode: "string" }).notNull(),
    deliverAt: timestamp("deliver_at", { withTimezone: true }).notNull(),
    status: text("status").$type<LetterStatus>().notNull().default("scheduled"),
    retryCount: smallint("retry_count").notNull().default(0),
    nextRetryAt: timestamp("next_retry_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_letters_due")
      .on(table.deliverAt)
      .where(sql`${table.status} = 'scheduled'`),
    index("idx_letters_stale_processing")
      .on(table.updatedAt)
      .where(sql`${table.status} = 'processing'`),
    index("idx_letters_deliver_date").on(table.deliverDate),
  ]
);

export const deliveryLogs = pgTable(
  "delivery_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    letterId: uuid("letter_id")
      .notNull()
      .references(() => letters.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerMessageId: text("provider_message_id"),
    status: text("status").notNull(),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_delivery_logs_letter_id").on(table.letterId)]
);

export type LetterRow = typeof letters.$inferSelect;
export type NewLetterRow = typeof letters.$inferInsert;
export type DeliveryLogRow = typeof deliveryLogs.$inferSelect;
