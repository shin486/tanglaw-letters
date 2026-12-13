"use client";

import React, { startTransition, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import {
  LanternIcon,
  RomanMeridianArc,
  TanglawTitlePlate,
} from "./LanternArtwork";
import styles from "./qr.module.css";

interface QrStudioProps {
  defaultBaseUrl: string;
  eventName: string;
  eventTagline: string;
}

function formatDisplayUrl(rawUrl: string): string {
  const withoutScheme = rawUrl.trim().replace(/^https?:\/\//i, "");
  return withoutScheme.endsWith("/") && !withoutScheme.includes("?")
    ? withoutScheme.slice(0, -1)
    : withoutScheme;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawCanvasLantern(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  alpha: number
) {
  const height = width * 1.25;
  const x = cx - width / 2;
  const y = cy - height / 2;
  const s = width / 64;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft warm amber halo behind the sky lantern
  const halo = ctx.createRadialGradient(
    cx,
    cy,
    width * 0.1,
    cx,
    cy,
    width * 1.9
  );
  halo.addColorStop(0, "rgba(244, 214, 132, 0.28)");
  halo.addColorStop(0.55, "rgba(218, 160, 74, 0.08)");
  halo.addColorStop(1, "rgba(18, 9, 29, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, width * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.scale(s, s);

  // Paper canopy
  const grad = ctx.createRadialGradient(32, 44, 2, 32, 42, 36);
  grad.addColorStop(0, "#FFF7DC");
  grad.addColorStop(0.52, "#F1C35A");
  grad.addColorStop(1, "#B87A1B");

  ctx.beginPath();
  ctx.moveTo(15, 19);
  ctx.bezierCurveTo(15, 10.5, 22.5, 6.5, 32, 6.5);
  ctx.bezierCurveTo(41.5, 6.5, 49, 10.5, 49, 19);
  ctx.lineTo(43.5, 55.5);
  ctx.bezierCurveTo(42.5, 59.5, 38, 61.5, 32, 61.5);
  ctx.bezierCurveTo(26, 61.5, 21.5, 59.5, 20.5, 55.5);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "#FBE39E";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Delicate bamboo ribs
  ctx.strokeStyle = "rgba(139, 86, 16, 0.42)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(23.5, 8.5);
  ctx.bezierCurveTo(21.5, 24, 22.5, 44, 25.5, 59.5);
  ctx.moveTo(40.5, 8.5);
  ctx.bezierCurveTo(42.5, 24, 41.5, 44, 38.5, 59.5);
  ctx.stroke();

  ctx.strokeStyle = "rgba(139, 86, 16, 0.28)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(16.5, 28);
  ctx.lineTo(47.5, 28);
  ctx.stroke();

  // Inner light core
  const core = ctx.createRadialGradient(32, 40, 1, 32, 40, 10);
  core.addColorStop(0, "rgba(255, 253, 245, 0.95)");
  core.addColorStop(1, "rgba(245, 201, 99, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(32, 40, 10, 0, Math.PI * 2);
  ctx.fill();

  // Base rim & steady flame
  ctx.fillStyle = "#5D320F";
  ctx.strokeStyle = "#E4B854";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(32, 59, 10.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FCE59B";
  ctx.beginPath();
  ctx.moveTo(32, 63.5);
  ctx.bezierCurveTo(30.2, 67.2, 30.2, 71.2, 32, 73.4);
  ctx.bezierCurveTo(33.8, 71.2, 33.8, 67.2, 32, 63.5);
  ctx.fill();

  ctx.restore();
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
  const displayUrl = formatDisplayUrl(targetUrl);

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
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const rootStyle = getComputedStyle(document.documentElement);
    const serifFont =
      rootStyle.getPropertyValue("--font-serif").trim() || "Georgia, serif";
    const sansFont =
      rootStyle.getPropertyValue("--font-sans").trim() || "system-ui, sans-serif";
    const monoFont =
      rootStyle.getPropertyValue("--font-mono").trim() ||
      "ui-monospace, monospace";

    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Twilight sky background & subtle atmospheric warmth
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 1600);
    skyGrad.addColorStop(0, "#12091D");
    skyGrad.addColorStop(0.52, "#1D0F2F");
    skyGrad.addColorStop(1, "#2D173A");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 1200, 1600);

    const crownGlow = ctx.createRadialGradient(600, 260, 20, 600, 260, 520);
    crownGlow.addColorStop(0, "rgba(218, 160, 74, 0.2)");
    crownGlow.addColorStop(0.5, "rgba(78, 38, 107, 0.22)");
    crownGlow.addColorStop(1, "rgba(18, 9, 29, 0)");
    ctx.fillStyle = crownGlow;
    ctx.fillRect(0, 0, 1200, 900);

    const qrHalo = ctx.createRadialGradient(600, 770, 40, 600, 770, 520);
    qrHalo.addColorStop(0, "rgba(218, 160, 74, 0.11)");
    qrHalo.addColorStop(1, "rgba(29, 15, 47, 0)");
    ctx.fillStyle = qrHalo;
    ctx.fillRect(0, 320, 1200, 980);

    // Sparse pinprick stars in upper twilight sky
    const stars = [
      { x: 118, y: 116, r: 2.0, a: 0.56 },
      { x: 222, y: 92, r: 1.4, a: 0.42 },
      { x: 356, y: 110, r: 1.8, a: 0.5 },
      { x: 856, y: 108, r: 1.8, a: 0.5 },
      { x: 984, y: 94, r: 1.5, a: 0.44 },
      { x: 1084, y: 128, r: 2.1, a: 0.58 },
      { x: 132, y: 360, r: 1.5, a: 0.36 },
      { x: 1068, y: 416, r: 1.7, a: 0.4 },
    ];
    for (const s of stars) {
      ctx.fillStyle = `rgba(255, 242, 198, ${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flanking glowing sky lanterns
    drawCanvasLantern(ctx, 232, 138, 30, 0.36);
    drawCanvasLantern(ctx, 156, 224, 66, 0.88);
    drawCanvasLantern(ctx, 1044, 286, 78, 0.92);

    // 2. Architectural double border + crisp corner miters
    ctx.strokeStyle = "#8D6319";
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 44, 1112, 1512);

    ctx.strokeStyle = "rgba(212, 164, 65, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(60, 60, 1080, 1480);

    ctx.strokeStyle = "#D4A441";
    ctx.lineWidth = 1.5;
    const cornerSize = 16;
    ctx.strokeRect(44, 44, cornerSize, cornerSize);
    ctx.strokeRect(1140, 44, cornerSize, cornerSize);
    ctx.strokeRect(44, 1540, cornerSize, cornerSize);
    ctx.strokeRect(1140, 1540, cornerSize, cornerSize);

    // 3. Full Roman-numeral meridian arc behind the title
    const meridianCx = 600;
    const meridianCy = 350;
    const outerR = 248;
    const innerR = 218;
    const dashedR = 192;
    const textR = 233;

    ctx.save();
    ctx.strokeStyle = "rgba(212, 164, 65, 0.34)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(
      meridianCx,
      meridianCy,
      outerR,
      ((-68 - 90) * Math.PI) / 180,
      ((68 - 90) * Math.PI) / 180
    );
    ctx.stroke();

    ctx.strokeStyle = "rgba(212, 164, 65, 0.2)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(
      meridianCx,
      meridianCy,
      innerR,
      ((-64 - 90) * Math.PI) / 180,
      ((64 - 90) * Math.PI) / 180
    );
    ctx.stroke();

    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = "rgba(212, 164, 65, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(
      meridianCx,
      meridianCy,
      dashedR,
      ((-60 - 90) * Math.PI) / 180,
      ((60 - 90) * Math.PI) / 180
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Degree ticks (-60..+60 every 5 deg)
    for (let deg = -60; deg <= 60; deg += 5) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const isMajor = deg % 15 === 0;
      const r1 = isMajor ? outerR - 11 : outerR - 5;
      ctx.strokeStyle = isMajor
        ? "rgba(231, 194, 107, 0.48)"
        : "rgba(231, 194, 107, 0.22)";
      ctx.lineWidth = isMajor ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.moveTo(
        meridianCx + r1 * Math.cos(rad),
        meridianCy + r1 * Math.sin(rad)
      );
      ctx.lineTo(
        meridianCx + outerR * Math.cos(rad),
        meridianCy + outerR * Math.sin(rad)
      );
      ctx.stroke();
    }

    // Roman numerals along zenith arc
    const numerals = [
      { label: "IX", deg: -45 },
      { label: "X", deg: -30 },
      { label: "XI", deg: -15 },
      { label: "XII", deg: 0 },
      { label: "I", deg: 15 },
      { label: "II", deg: 30 },
      { label: "III", deg: 45 },
    ];
    ctx.fillStyle = "rgba(244, 214, 132, 0.56)";
    ctx.font = `400 18px ${serifFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const n of numerals) {
      const rad = ((n.deg - 90) * Math.PI) / 180;
      const x = meridianCx + textR * Math.cos(rad);
      const y = meridianCy + textR * Math.sin(rad);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((n.deg * Math.PI) / 180);
      ctx.fillText(n.label, 0, 0);
      ctx.restore();
    }

    // Zenith plumb line & dot
    ctx.strokeStyle = "rgba(244, 214, 132, 0.25)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(meridianCx, meridianCy - innerR + 8);
    ctx.lineTo(meridianCx, meridianCy - 140);
    ctx.stroke();
    ctx.fillStyle = "rgba(244, 214, 132, 0.52)";
    ctx.beginPath();
    ctx.arc(meridianCx, meridianCy - innerR + 8, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Soft faded horizon rule under title zone
    const horizonGrad = ctx.createLinearGradient(250, 350, 950, 350);
    horizonGrad.addColorStop(0, "rgba(212, 164, 65, 0)");
    horizonGrad.addColorStop(0.25, "rgba(212, 164, 65, 0.22)");
    horizonGrad.addColorStop(0.75, "rgba(212, 164, 65, 0.22)");
    horizonGrad.addColorStop(1, "rgba(212, 164, 65, 0)");
    ctx.strokeStyle = horizonGrad;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(250, 350);
    ctx.lineTo(950, 350);
    ctx.stroke();
    ctx.restore();

    // 4. 3D Brass Title Plate + Tagline
    let drewTitlePlate = false;
    if (eventName.trim().toLowerCase() === "tanglaw ii") {
      try {
        const titleImg = await loadCanvasImage("/art/tanglaw-title-3d.png");
        const targetW = 720;
        const targetH = Math.round((titleImg.height / titleImg.width) * targetW);
        ctx.save();
        ctx.shadowColor = "rgba(8, 3, 15, 0.65)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
        ctx.drawImage(
          titleImg,
          (1200 - targetW) / 2,
          242 - targetH / 2,
          targetW,
          targetH
        );
        ctx.restore();
        drewTitlePlate = true;
      } catch {
        drewTitlePlate = false;
      }
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    if (!drewTitlePlate) {
      ctx.fillStyle = "#F4D684";
      ctx.font = `600 84px ${serifFont}`;
      ctx.fillText(eventName.toUpperCase(), 600, 268);
    }

    ctx.fillStyle = "#F4D684";
    ctx.font = `italic 400 40px ${serifFont}`;
    ctx.fillText(eventTagline, 600, 358);

    // Tapered brass divider above QR frame
    const divGrad = ctx.createLinearGradient(420, 402, 780, 402);
    divGrad.addColorStop(0, "rgba(212, 164, 65, 0)");
    divGrad.addColorStop(0.5, "rgba(212, 164, 65, 0.7)");
    divGrad.addColorStop(1, "rgba(212, 164, 65, 0)");
    ctx.fillStyle = divGrad;
    ctx.fillRect(420, 402, 360, 1.5);

    // 5. Double-matted warm cotton parchment QR frame (QR matrix remains clean)
    const qrBoxSize = 632;
    const qrBoxX = (1200 - qrBoxSize) / 2;
    const qrBoxY = 450;

    ctx.save();
    ctx.shadowColor = "rgba(6, 2, 12, 0.52)";
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#FAF4E6";
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
    ctx.restore();

    ctx.strokeStyle = "#D4A441";
    ctx.lineWidth = 2;
    ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

    ctx.strokeStyle = "#C8AD7A";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      qrBoxX + 12,
      qrBoxY + 12,
      qrBoxSize - 24,
      qrBoxSize - 24
    );

    const qrImg = await loadCanvasImage(pngDataUrl);
    const qrPad = (qrBoxSize - 556) / 2;
    ctx.drawImage(qrImg, qrBoxX + qrPad, qrBoxY + qrPad, 556, 556);

    // 6. Action Callout (zero middots)
    ctx.textAlign = "center";
    ctx.fillStyle = "#F6EEDC";
    ctx.font = `600 42px ${serifFont}`;
    ctx.fillText("Write a Letter to Your Future Self", 600, 1170);

    ctx.fillStyle = "#CBBAD9";
    ctx.font = `400 24px ${sansFont}`;
    ctx.fillText(
      "Scan with your phone camera to seal a private letter for a future date.",
      600,
      1222
    );

    ctx.fillStyle = "#F4D684";
    ctx.font = `500 23px ${monoFont}`;
    ctx.fillText(displayUrl, 600, 1286);

    // 7. Anchored two-column print footer with centered 4-point brass star (zero middots)
    const ruleY = 1366;
    ctx.strokeStyle = "rgba(212, 164, 65, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(104, ruleY);
    ctx.lineTo(568, ruleY);
    ctx.moveTo(632, ruleY);
    ctx.lineTo(1096, ruleY);
    ctx.stroke();

    const starCx = 600;
    const starCy = ruleY;
    const starRx = 12;
    const starRy = 15;
    const starGrad = ctx.createLinearGradient(
      starCx,
      starCy - starRy,
      starCx,
      starCy + starRy
    );
    starGrad.addColorStop(0, "#FAF0CC");
    starGrad.addColorStop(0.55, "#E8C15A");
    starGrad.addColorStop(1, "#B88628");
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    ctx.moveTo(starCx, starCy - starRy);
    ctx.quadraticCurveTo(starCx, starCy, starCx + starRx, starCy);
    ctx.quadraticCurveTo(starCx, starCy, starCx, starCy + starRy);
    ctx.quadraticCurveTo(starCx, starCy, starCx - starRx, starCy);
    ctx.quadraticCurveTo(starCx, starCy, starCx, starCy - starRy);
    ctx.closePath();
    ctx.fill();

    let crestDrawn = false;
    try {
      const crestImg = await loadCanvasImage("/art/jpia-dlsl-crest.png");
      ctx.drawImage(crestImg, 104, 1412, 76, 76);
      crestDrawn = true;
    } catch {
      crestDrawn = false;
    }

    const leftTextX = crestDrawn ? 198 : 104;
    ctx.textAlign = "left";
    ctx.fillStyle = "#F4D684";
    ctx.font = `500 23px ${serifFont}`;
    ctx.fillText("Junior Philippine Institute of Accountants", leftTextX, 1442);

    ctx.fillStyle = "#CBBAD9";
    ctx.font = `400 19px ${sansFont}`;
    ctx.fillText("De La Salle Lipa Local Chapter", leftTextX, 1474);

    let kairosDrawn = false;
    try {
      const kairosImg = await loadCanvasImage("/art/kairos-jpia-logo.png");
      const targetH = 78;
      const drawW = Math.round((kairosImg.width / kairosImg.height) * targetH);
      ctx.drawImage(kairosImg, 1096 - drawW, 1392, drawW, targetH);
      kairosDrawn = true;
    } catch {
      kairosDrawn = false;
    }

    ctx.textAlign = "right";
    if (kairosDrawn) {
      ctx.fillStyle = "#CBBAD9";
      ctx.font = `400 19px ${sansFont}`;
      ctx.fillText("January 23–24, 2027", 1096, 1496);
    } else {
      ctx.fillStyle = "#F4D684";
      ctx.font = `600 21px ${sansFont}`;
      ctx.fillText("KAIROS JPIA", 1096, 1442);

      ctx.fillStyle = "#CBBAD9";
      ctx.font = `400 19px ${sansFont}`;
      ctx.fillText("January 23–24, 2027", 1096, 1474);
    }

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
          <div className={styles.posterMeridian} aria-hidden="true">
            <RomanMeridianArc />
          </div>
          <div className={styles.posterLanternLeft} aria-hidden="true">
            <LanternIcon size={24} />
          </div>
          <div className={styles.posterLanternRight} aria-hidden="true">
            <LanternIcon size={28} />
          </div>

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
                    width: 228,
                    height: 228,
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
              Write a Letter to Your Future Self
            </p>
            <p className={styles.posterScanSub}>
              Scan with your phone camera to seal a private letter for a future
              date.
            </p>
            <p className={styles.posterUrl}>{displayUrl}</p>

            <div className={styles.posterDivider} aria-hidden="true">
              <span className={styles.posterDividerRule} />
              <svg
                width="14"
                height="16"
                viewBox="0 0 14 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={styles.posterDividerStar}
              >
                <path
                  d="M7 0.5 Q7 8 13.5 8 Q7 8 7 15.5 Q7 8 0.5 8 Q7 8 7 0.5 Z"
                  fill="#E8C15A"
                />
              </svg>
              <span className={styles.posterDividerRule} />
            </div>

            <div className={styles.posterFooter}>
              <div className={styles.posterFooterLeft}>
                <Image
                  src="/art/jpia-dlsl-crest.png"
                  alt="JPIA De La Salle Lipa"
                  width={36}
                  height={36}
                  loading="eager"
                  className={styles.posterCrest}
                />
                <div className={styles.posterFooterCopy}>
                  <span className={styles.posterFooterOrg}>
                    Junior Philippine Institute of Accountants
                  </span>
                  <span className={styles.posterFooterSub}>
                    De La Salle Lipa Local Chapter
                  </span>
                </div>
              </div>
              <div className={styles.posterFooterRight}>
                <Image
                  src="/art/kairos-jpia-logo.png"
                  alt="KAIROS JPIA — In Time, With Grace"
                  width={96}
                  height={67}
                  loading="eager"
                  className={styles.posterKairosLogo}
                />
                <span className={styles.posterFooterDate}>
                  January 23–24, 2027
                </span>
              </div>
            </div>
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
              style={{ fontSize: "1.32rem", marginBottom: "0.3rem" }}
            >
              Write a Letter to Your Future Self
            </p>
            <p className={styles.posterUrl} style={{ fontSize: "0.94rem" }}>
              {displayUrl}
            </p>
            <p className={styles.stageColophon}>
              Junior Philippine Institute of Accountants — De La Salle Lipa
              Local Chapter
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
