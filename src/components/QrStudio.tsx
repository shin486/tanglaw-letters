"use client";

import React, { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { RomanMeridianArc, TanglawTitlePlate } from "./LanternArtwork";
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
          dark: "#1D0F2F",
          light: "#FAF4E6",
        },
      }),
      QRCode.toString(targetUrl, {
        type: "svg",
        margin: 2,
        errorCorrectionLevel: "H",
        color: {
          dark: "#1D0F2F",
          light: "#FAF4E6",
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

    // Twilight gradient background matching Horizon Arch palette
    const grad = ctx.createLinearGradient(0, 0, 0, 1600);
    grad.addColorStop(0, "#12091D");
    grad.addColorStop(0.5, "#1D0F2F");
    grad.addColorStop(1, "#311A3B");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 1600);

    // Double hairline antique-brass border frame
    ctx.strokeStyle = "#8D6319";
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 1112, 1512);
    ctx.strokeStyle = "rgba(212, 164, 65, 0.48)";
    ctx.lineWidth = 2;
    ctx.strokeRect(62, 62, 1076, 1476);

    // Subtle Roman meridian arch behind the title
    ctx.save();
    ctx.strokeStyle = "rgba(212, 164, 65, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(600, 320, 230, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(600, 320, 196, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Load 3D brass title plate if default eventName, fallback to serif text
    let drewTitlePlate = false;
    if (eventName.trim().toLowerCase() === "tanglaw ii") {
      try {
        const titleImg = new Image();
        titleImg.src = "/art/tanglaw-title-3d.png";
        await new Promise<void>((resolve, reject) => {
          titleImg.onload = () => resolve();
          titleImg.onerror = () => reject(new Error("Title plate failed"));
        });
        const targetW = 760;
        const targetH = Math.round((titleImg.height / titleImg.width) * targetW);
        ctx.drawImage(
          titleImg,
          (1200 - targetW) / 2,
          205 - targetH / 2,
          targetW,
          targetH
        );
        drewTitlePlate = true;
      } catch {
        drewTitlePlate = false;
      }
    }

    ctx.textAlign = "center";
    if (!drewTitlePlate) {
      ctx.fillStyle = "#F4D684";
      ctx.font = "600 84px Georgia, serif";
      ctx.fillText(eventName.toUpperCase(), 600, 235);
    }

    ctx.fillStyle = "#F4D684";
    ctx.font = "italic 40px Georgia, serif";
    ctx.fillText(eventTagline, 600, 345);

    // Fine brass divider
    ctx.fillStyle = "rgba(212, 164, 65, 0.55)";
    ctx.fillRect(360, 390, 480, 2);

    // Warm ivory QR frame
    const qrBoxSize = 680;
    const qrBoxX = (1200 - qrBoxSize) / 2;
    const qrBoxY = 450;
    ctx.fillStyle = "#FAF4E6";
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
    ctx.strokeStyle = "#D4A441";
    ctx.lineWidth = 4;
    ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

    const img = new Image();
    img.src = pngDataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not render QR image"));
    });
    ctx.drawImage(img, qrBoxX + 36, qrBoxY + 36, qrBoxSize - 72, qrBoxSize - 72);

    // Footer call to action + colophon
    ctx.fillStyle = "#F6EEDC";
    ctx.font = "700 38px sans-serif";
    ctx.fillText("Scan to Write a Letter to Your Future Self", 600, 1230);

    ctx.fillStyle = "#CBBAD9";
    ctx.font = "400 28px sans-serif";
    ctx.fillText("January 23–24, 2027 · Delivered Right on Time", 600, 1288);

    ctx.fillStyle = "#F4D684";
    ctx.font = "600 23px monospace";
    ctx.fillText(targetUrl, 600, 1365);

    ctx.fillStyle = "#CBBAD9";
    ctx.font = "600 20px sans-serif";
    ctx.fillText(
      "JPIA — DE LA SALLE LIPA LOCAL CHAPTER · KAIROS JPIA",
      600,
      1465
    );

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
        <h1 className={styles.title}>{eventName} Event QR Studio</h1>
        <p className={styles.subtitle}>
          Generated directly in your browser—unlimited scans, zero subscription
          fees, and ready for print standees or venue screens.
        </p>
      </header>

      <div className={styles.grid}>
        <section className={styles.card} aria-label="QR Code Settings">
          <div className={styles.cardInner}>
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
              <span className={styles.label} id="qr-mode-label">
                Target Mode
              </span>
              <div
                className={styles.modeTabs}
                role="group"
                aria-labelledby="qr-mode-label"
              >
                <button
                  id="qr-mode-mobile"
                  type="button"
                  aria-pressed={mode === "mobile"}
                  className={`${styles.modeTab} ${
                    mode === "mobile" ? styles.modeTabActive : ""
                  }`}
                  onClick={() => setMode("mobile")}
                >
                  Attendee Phone
                </button>
                <button
                  id="qr-mode-kiosk"
                  type="button"
                  aria-pressed={mode === "kiosk"}
                  className={`${styles.modeTab} ${
                    mode === "kiosk" ? styles.modeTabActive : ""
                  }`}
                  onClick={() => setMode("kiosk")}
                >
                  Booth Tablet
                </button>
              </div>
            </div>

            {qrError ? (
              <p style={{ color: "#7d1b1b", fontSize: "0.86rem" }}>{qrError}</p>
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
              crisp Canva / Illustrator / Photoshop placement on Tanglaw II
              standees, and test-scan on both iOS and Android before printing.
            </p>
          </div>
        </section>

        <aside className={styles.posterPreview} aria-label="QR Poster Preview">
          <div className={styles.posterInner}>
            <TanglawTitlePlate
              eventName={eventName}
              variant="poster"
              headingLevel="h2"
              className={styles.posterTitlePlate}
            />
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
                    color: "#23142c",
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
            <p className={styles.posterColophon}>JPIA DLSL · KAIROS JPIA</p>
          </div>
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

          <div className={styles.stageMeridian}>
            <RomanMeridianArc />
          </div>

          <div className={styles.stageContent}>
            <TanglawTitlePlate
              eventName={eventName}
              variant="stage"
              headingLevel="h2"
              className={styles.posterTitlePlate}
            />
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
              style={{ fontSize: "1.22rem", marginBottom: "0.3rem" }}
            >
              Scan to Write a Letter to Your Future Self
            </p>
            <p className={styles.posterUrl} style={{ fontSize: "0.94rem" }}>
              {targetUrl}
            </p>
            <p className={styles.posterColophon}>
              Junior Philippine Institute of Accountants · De La Salle Lipa
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
