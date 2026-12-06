"use client";

import React, { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import styles from "./qr.module.css";

interface QrStudioProps {
  defaultBaseUrl: string;
  eventName: string;
  eventTagline: string;
}

export function QrStudio({
  defaultBaseUrl,
  eventName,
  eventTagline,
}: QrStudioProps) {
  const [baseUrl, setBaseUrl] = useState(defaultBaseUrl);
  const [mode, setMode] = useState<"mobile" | "kiosk">("mobile");
  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [fullscreen, setFullscreen] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const origin = window.location.origin;
    if (origin) {
      startTransition(() => {
        setBaseUrl(origin);
      });
    }
  }, []);

  const normalizedBase = baseUrl.trim().replace(/\/+$/, "");
  const targetUrl =
    mode === "kiosk" ? `${normalizedBase}/?kiosk=1` : `${normalizedBase}/`;

  useEffect(() => {
    if (!normalizedBase) return;
    let active = true;

    Promise.all([
      QRCode.toDataURL(targetUrl, {
        width: 1200,
        margin: 2,
        errorCorrectionLevel: "H",
        color: {
          dark: "#221336",
          light: "#FDF8EC",
        },
      }),
      QRCode.toString(targetUrl, {
        type: "svg",
        margin: 2,
        errorCorrectionLevel: "H",
        color: {
          dark: "#221336",
          light: "#FDF8EC",
        },
      }),
    ])
      .then(([dataUrl, svg]) => {
        if (!active) return;
        setPngDataUrl(dataUrl);
        setSvgMarkup(svg);
        setQrError(null);
      })
      .catch((err) => {
        if (!active) return;
        setQrError(
          err instanceof Error ? err.message : "Could not generate QR code."
        );
      });

    return () => {
      active = false;
    };
  }, [normalizedBase, targetUrl]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const triggerDownload = (href: string, filename: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadPng = () => {
    if (!pngDataUrl) return;
    triggerDownload(pngDataUrl, `tanglaw-ii-qr-${mode}.png`);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `tanglaw-ii-qr-${mode}.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPoster = async () => {
    if (!pngDataUrl) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Twilight gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, 1600);
    grad.addColorStop(0, "#1B1029");
    grad.addColorStop(0.55, "#2C1742");
    grad.addColorStop(1, "#180D24");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 1600);

    // Subtle gold border frame
    ctx.strokeStyle = "#E8C15A";
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, 1104, 1504);

    // Header text
    ctx.textAlign = "center";
    ctx.fillStyle = "#E8C15A";
    ctx.font = "600 24px sans-serif";
    ctx.fillText(
      "JPIA — DE LA SALLE LIPA LOCAL CHAPTER · KAIROS JPIA",
      600,
      155
    );

    ctx.fillStyle = "#F7DC88";
    ctx.font = "700 84px Georgia, serif";
    ctx.fillText(eventName, 600, 265);

    ctx.fillStyle = "#EDD8A5";
    ctx.font = "italic 42px Georgia, serif";
    ctx.fillText(eventTagline, 600, 330);

    // Gold divider
    ctx.fillStyle = "#E8C15A";
    ctx.fillRect(360, 375, 480, 3);

    // White/parchment QR frame
    const qrBoxSize = 680;
    const qrBoxX = (1200 - qrBoxSize) / 2;
    const qrBoxY = 445;
    ctx.fillStyle = "#FDF8EC";
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
    ctx.strokeStyle = "#E8C15A";
    ctx.lineWidth = 5;
    ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

    const img = new Image();
    img.src = pngDataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not render QR image"));
    });
    ctx.drawImage(img, qrBoxX + 36, qrBoxY + 36, qrBoxSize - 72, qrBoxSize - 72);

    // Footer call to action
    ctx.fillStyle = "#F8F1E1";
    ctx.font = "700 40px sans-serif";
    ctx.fillText("Scan to Write a Letter to Your Future Self", 600, 1235);

    ctx.fillStyle = "#D6C5E6";
    ctx.font = "400 28px sans-serif";
    ctx.fillText("January 23–24, 2027 · Delivered Right on Time", 600, 1295);

    ctx.fillStyle = "#E8C15A";
    ctx.font = "600 24px monospace";
    ctx.fillText(targetUrl, 600, 1390);

    const posterUrl = canvas.toDataURL("image/png");
    triggerDownload(posterUrl, "tanglaw-ii-printable-qr-poster.png");
  };

  return (
    <div className={styles.shell}>
      <div className={styles.topBar}>
        <Link href="/" className={styles.backLink}>
          &larr; Back to Letter Composer
        </Link>
        <Link href="/admin" className={styles.backLink}>
          Organizer Admin &rarr;
        </Link>
      </div>

      <header className={styles.header}>
        <p className={styles.eyebrow}>Zero-Cost Local QR Studio</p>
        <h1 className={styles.title}>{eventName} Event QR Code</h1>
        <p className={styles.subtitle}>
          Generated directly in your browser — unlimited scans, zero subscription
          fees, and ready for print posters or venue screens.
        </p>
      </header>

      <div className={styles.grid}>
        <section className={styles.card} aria-label="QR Code Settings">
          <h2 className={styles.cardTitle}>Configure &amp; Export</h2>

          <div className={styles.field}>
            <label htmlFor="qr-url-input" className={styles.label}>
              Live Event Base URL
            </label>
            <input
              id="qr-url-input"
              type="url"
              className={styles.input}
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://tanglaw-letters.vercel.app"
            />
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Target Mode</span>
            <div className={styles.modeRow}>
              <button
                id="qr-mode-mobile"
                type="button"
                className={`${styles.modeBtn} ${
                  mode === "mobile" ? styles.modeBtnActive : ""
                }`}
                onClick={() => setMode("mobile")}
              >
                Attendee Phone (/)
              </button>
              <button
                id="qr-mode-kiosk"
                type="button"
                className={`${styles.modeBtn} ${
                  mode === "kiosk" ? styles.modeBtnActive : ""
                }`}
                onClick={() => setMode("kiosk")}
              >
                Booth Tablet (/?kiosk=1)
              </button>
            </div>
          </div>

          {qrError ? (
            <p style={{ color: "#8a1f1f", fontSize: "0.86rem" }}>{qrError}</p>
          ) : null}

          <div className={styles.actionsCol}>
            <button
              id="download-qr-poster"
              type="button"
              className={styles.primaryBtn}
              disabled={!pngDataUrl}
              onClick={handleDownloadPoster}
            >
              Download Printable Tanglaw II Poster (PNG)
            </button>
            <button
              id="download-qr-png"
              type="button"
              className={styles.secondaryBtn}
              disabled={!pngDataUrl}
              onClick={handleDownloadPng}
            >
              Download Raw QR Code (1200&times;1200 PNG)
            </button>
            <button
              id="download-qr-svg"
              type="button"
              className={styles.secondaryBtn}
              disabled={!svgMarkup}
              onClick={handleDownloadSvg}
            >
              Download Vector QR Code (SVG for Pubmats)
            </button>
            <button
              id="toggle-fullscreen-qr"
              type="button"
              className={styles.darkStageBtn}
              disabled={!pngDataUrl}
              onClick={() => setFullscreen(true)}
            >
              Open Full-Screen Projector / Booth Display
            </button>
          </div>

          <p className={styles.tip}>
            Tip for the JPIA pubmat team: export the <strong>SVG</strong> for
            Crisp Canva / Illustrator / Photoshop placement on Tanglaw II
            standees, and test-scan on both iOS and Android before printing.
          </p>
        </section>

        <aside className={styles.posterPreview} aria-label="QR Poster Preview">
          <p className={styles.posterEyebrow}>JPIA DLSL · KAIROS JPIA</p>
          <h2 className={styles.posterTitle}>{eventName}</h2>
          <p className={styles.posterTagline}>{eventTagline}</p>

          <div className={styles.qrFrame}>
            {pngDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pngDataUrl}
                alt={`QR code linking to ${targetUrl}`}
                className={styles.qrImg}
              />
            ) : (
              <div
                style={{
                  width: 240,
                  height: 240,
                  display: "grid",
                  placeItems: "center",
                  color: "#221336",
                  fontSize: "0.85rem",
                }}
              >
                Generating QR…
              </div>
            )}
          </div>

          <p className={styles.posterScanCopy}>
            Scan to Write a Letter to Your Future Self
          </p>
          <p className={styles.posterUrl}>{targetUrl}</p>
        </aside>
      </div>

      {fullscreen && pngDataUrl ? (
        <div className={styles.fullscreenStage} role="dialog" aria-modal="true">
          <button
            type="button"
            className={styles.fullscreenExit}
            onClick={() => setFullscreen(false)}
          >
            Exit Full Screen (ESC)
          </button>
          <p className={styles.posterEyebrow}>
            Junior Philippine Institute of Accountants · De La Salle Lipa
          </p>
          <h2
            className={styles.title}
            style={{ fontSize: "clamp(2.4rem, 5vw, 3.6rem)" }}
          >
            {eventName}
          </h2>
          <p className={styles.posterTagline} style={{ fontSize: "1.45rem" }}>
            {eventTagline}
          </p>

          <div className={styles.fullscreenQrFrame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pngDataUrl}
              alt={`Full-screen QR code for ${targetUrl}`}
              className={styles.fullscreenQrImg}
            />
          </div>

          <p
            className={styles.posterScanCopy}
            style={{ fontSize: "1.25rem", marginBottom: "0.35rem" }}
          >
            Scan to Write a Letter to Your Future Self
          </p>
          <p className={styles.posterUrl} style={{ fontSize: "0.95rem" }}>
            {targetUrl}
          </p>
        </div>
      ) : null}
    </div>
  );
}
