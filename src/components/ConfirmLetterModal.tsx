"use client";

import React, { useEffect, useState } from "react";
import { formatDisplayDate } from "@/lib/dates";
import { DEFAULT_LETTER_SUBJECT } from "@/lib/validation";
import styles from "./composer.module.css";

interface ConfirmLetterModalProps {
  open: boolean;
  recipientEmail: string;
  senderName: string;
  subject: string;
  body: string;
  deliverDate: string;
  submitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onConfirmSubmit: () => void;
}

export function ConfirmLetterModal({
  open,
  recipientEmail,
  senderName,
  subject,
  body,
  deliverDate,
  submitting,
  serverError,
  onClose,
  onConfirmSubmit,
}: ConfirmLetterModalProps) {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const trimmedBody = body.trim();
  const excerpt =
    trimmedBody.length > 220 ? `${trimmedBody.slice(0, 220)}…` : trimmedBody;

  return (
    <div
      className={styles.modalOverlay}
      role="presentation"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-modal-title" className={styles.modalTitle}>
          Double-Check Before Sealing
        </h2>
        <p className={styles.modalSub}>
          Please check every letter of your email address and your delivery date
          carefully. There is no automated link check — this manual review keeps
          your lantern on course.
        </p>

        <div className={styles.summaryBox}>
          <div>
            <div className={styles.summaryItemLabel}>Deliver To</div>
            <div className={styles.summaryHighlight}>{recipientEmail}</div>
          </div>

          <div>
            <div className={styles.summaryItemLabel}>Scheduled Arrival</div>
            <div className={styles.summaryHighlight}>
              {formatDisplayDate(deliverDate)} · 8:00 AM PHT
            </div>
          </div>

          <div>
            <div className={styles.summaryItemLabel}>Subject</div>
            <div className={styles.summaryText}>
              {subject.trim() || DEFAULT_LETTER_SUBJECT}
            </div>
          </div>

          {senderName.trim() ? (
            <div>
              <div className={styles.summaryItemLabel}>From</div>
              <div className={styles.summaryText}>{senderName.trim()}</div>
            </div>
          ) : null}

          <div>
            <div className={styles.summaryItemLabel}>Letter Preview</div>
            <div className={styles.excerpt}>{excerpt}</div>
          </div>
        </div>

        <label className={styles.confirmCheckLabel} htmlFor="manual-confirm-checkbox">
          <input
            id="manual-confirm-checkbox"
            type="checkbox"
            className={styles.confirmCheckbox}
            checked={checked}
            disabled={submitting}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <span>
            I manually double-checked the recipient email address and delivery
            date above.
          </span>
        </label>

        {serverError ? (
          <div className={styles.noticeError} role="alert" style={{ marginBottom: "1rem" }}>
            {serverError}
          </div>
        ) : null}

        <div className={styles.modalActions}>
          <button
            id="edit-letter-btn"
            type="button"
            className={styles.secondaryBtn}
            disabled={submitting}
            onClick={onClose}
          >
            Go Back &amp; Edit
          </button>
          <button
            id="submit-letter-btn"
            type="button"
            className={styles.primaryBtn}
            disabled={!checked || submitting}
            onClick={onConfirmSubmit}
          >
            {submitting ? "Sealing Lantern…" : "Release My Lantern"}
          </button>
        </div>
      </div>
    </div>
  );
}
