"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { formatTimeHorizon } from "@/lib/dates";
import { BrassSealEmblem } from "./LanternArtwork";
import styles from "./composer.module.css";

interface LanternSuccessProps {
  recipientEmail: string;
  deliverDate?: string;
  deliverDateDisplay: string;
  deliverTimeDisplay: string;
  kioskMode: boolean;
  onReset: () => void;
}

export function LanternSuccess({
  recipientEmail,
  deliverDate,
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

  const horizon = deliverDate ? formatTimeHorizon(deliverDate) : "";

  return (
    <div className={styles.successWrap}>
      <div className={styles.lanternArchFrame} aria-hidden="true">
        <div className={styles.lanternArchInner}>
          <Image
            src="/art/tanglaw-lantern-arch.png"
            alt=""
            width={540}
            height={720}
            priority
            className={styles.lanternPlateImg}
          />
        </div>
      </div>

      <h2 className={styles.successTitle}>Your Lantern Is Aligned in Time</h2>
      <p className={styles.successText}>
        Your letter is sealed and resting safely in the Tanglaw II archive until
        your chosen morning arrives.
      </p>

      <div className={styles.certificateLedger}>
        <div className={styles.certificateRow}>
          <span className={styles.summaryItemLabel}>Recipient</span>
          <span className={styles.summaryHighlight}>{recipientEmail}</span>
        </div>
        <div className={styles.certificateDateRow}>
          <BrassSealEmblem size={32} className={styles.arrivalSeal} />
          <div className={styles.arrivalCopy}>
            <span className={styles.summaryItemLabel}>Scheduled Arrival</span>
            <span className={styles.arrivalDate}>{deliverDateDisplay}</span>
            <span className={styles.arrivalMeta}>
              {deliverTimeDisplay}
              {horizon ? ` · ${horizon}` : ""}
            </span>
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
