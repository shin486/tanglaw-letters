import { z } from "zod";
import {
  getMaxDeliverDate,
  getMinDeliverDate,
  isValidDateString,
} from "./dates";
import { normalizeEmail } from "./email-guards";

export const DEFAULT_LETTER_SUBJECT = "A Light from Tanglaw II — Aligned in Time";
export const MIN_BODY_LENGTH = 10;
export const MAX_BODY_LENGTH = 10_000;

export function buildCreateLetterSchema(now?: Date) {
  return z
    .object({
      recipientEmail: z
        .string()
        .trim()
        .pipe(z.email("Please enter a valid recipient email address.")),
      confirmEmail: z
        .string()
        .trim()
        .pipe(z.email("Please re-type the recipient email address.")),
      senderName: z
        .string()
        .trim()
        .max(80, "Sender name must be 80 characters or fewer.")
        .optional()
        .default(""),
      subject: z
        .string()
        .trim()
        .max(140, "Subject must be 140 characters or fewer.")
        .optional()
        .default(""),
      body: z
        .string()
        .trim()
        .min(
          MIN_BODY_LENGTH,
          `Your letter must be at least ${MIN_BODY_LENGTH} characters long.`
        )
        .max(
          MAX_BODY_LENGTH,
          `Your letter must be ${MAX_BODY_LENGTH.toLocaleString()} characters or fewer.`
        ),
      deliverDate: z
        .string()
        .trim()
        .refine(isValidDateString, "Please choose a valid delivery date."),
      manualConfirmed: z.literal(true, {
        error: "Please check the confirmation box before releasing your lantern.",
      }),
      passcode: z.string().trim().max(64).optional().default(""),
      turnstileToken: z.string().trim().optional().default(""),
      website: z.string().optional().default(""),
    })
    .superRefine((data, ctx) => {
      if (
        normalizeEmail(data.recipientEmail) !== normalizeEmail(data.confirmEmail)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmEmail"],
          message: "Email addresses do not match. Please double-check both fields.",
        });
      }

      if (data.website && data.website.trim().length > 0) {
        ctx.addIssue({
          code: "custom",
          path: ["website"],
          message: "Submission rejected.",
        });
      }

      const refNow = now ?? new Date();
      const minDate = getMinDeliverDate(refNow);
      const maxDate = getMaxDeliverDate(refNow);

      if (data.deliverDate < minDate) {
        ctx.addIssue({
          code: "custom",
          path: ["deliverDate"],
          message: `Delivery date must be on or after ${minDate} (Manila time).`,
        });
      } else if (data.deliverDate > maxDate) {
        ctx.addIssue({
          code: "custom",
          path: ["deliverDate"],
          message: `Delivery date cannot be later than ${maxDate}.`,
        });
      }
    })
    .transform((data) => ({
      recipientEmail: normalizeEmail(data.recipientEmail),
      confirmEmail: normalizeEmail(data.confirmEmail),
      senderName: data.senderName.trim() || null,
      subject: data.subject.trim() || DEFAULT_LETTER_SUBJECT,
      body: data.body.trim(),
      deliverDate: data.deliverDate,
      manualConfirmed: data.manualConfirmed,
      passcode: data.passcode.trim(),
      turnstileToken: data.turnstileToken.trim(),
    }));
}

export const createLetterSchema = buildCreateLetterSchema();

export const adminUpdateLetterSchema = z.object({
  id: z.uuid("Invalid letter ID."),
  recipientEmail: z
    .string()
    .trim()
    .pipe(z.email("Please enter a valid email address."))
    .transform(normalizeEmail),
  resetToScheduled: z.boolean().optional(),
});

export type CreateLetterInput = z.input<ReturnType<typeof buildCreateLetterSchema>>;
export type ParsedCreateLetter = z.output<ReturnType<typeof buildCreateLetterSchema>>;
export type AdminUpdateLetterInput = z.infer<typeof adminUpdateLetterSchema>;
