"use client";

import React, { useEffect, useState } from "react";
import { BrassSealEmblem, LanternIcon } from "./LanternArtwork";
import styles from "./composer.module.css";

interface LanternSuccessProps {
  recipientEmail: string;
  deliverDateDisplay: string;
  deliverTimeDisplay: string;
  kioskMode: boolean;
  onReset: () => void;
}

export function LanternSuccess({
  recipientEmail,
  deliverDateDisplay,
  deliverTimeDisplay,
  kioskMode,
  onReset,
}: LanternSuccessProps) {
  const [secondsLeft, setSecondsLeft] = useState(15);

  useEffect(() => {
    if (!kioskMode) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [kioskMode]);

  useEffect(() => {
    if (kioskMode && secondsLeft === 0) {
      onReset();
    }
  }, [kioskMode, secondsLeft, onReset]);

  return (
    <div className={styles.successWrap}>
      <div className={styles.lanternStage} aria-hidden="true">
        <span className={`${styles.emberDot} ${styles.emberA}`} />
        <span className={`${styles.emberDot} ${styles.emberB}`} />
        <span className={`${styles.emberDot} ${styles.emberC}`} />
        <div className={styles.lanternAscend}>
          <LanternIcon size={64} />
        </div>
      </div>

      <h2 className={styles.successTitle}>Your Lantern Is Aligned in Time</h2>
      <p className={styles.successText}>
        Your letter has been sealed and encrypted. It will rest safely in the
        Tanglaw II archive until your chosen morning arrives.
      </p>

      <div className={styles.successMetaCard}>
        <div className={styles.successMetaRow}>
          <div className={styles.summaryItemLabel}>Recipient</div>
          <div className={styles.summaryHighlight}>{recipientEmail}</div>
        </div>
        <div className={styles.successDateRow}>
          <BrassSealEmblem size={32} className={styles.arrivalSeal} />
          <div className={styles.arrivalCopy}>
            <div className={styles.summaryItemLabel}>Scheduled Arrival</div>
            <span className={styles.arrivalDate}>{deliverDateDisplay}</span>
            <span className={styles.arrivalMeta}>{deliverTimeDisplay}</span>
          </div>
        </div>
      </div>

      <button
        id="write-another-btn"
        type="button"
        className={styles.primaryBtn}
        onClick={onReset}
      >
        Write Another Letter
      </button>

      {kioskMode ? (
        <p className={styles.kioskCountdown}>
          Booth kiosk mode: automatically resetting in {secondsLeft}s…
        </p>
      ) : null}
    </div>
  );
}
