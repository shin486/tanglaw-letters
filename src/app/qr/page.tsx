import React from "react";
import type { Metadata } from "next";
import { SkyLanternBackdrop } from "@/components/LanternArtwork";
import { QrStudio } from "@/components/QrStudio";

export const metadata: Metadata = {
  title: "Event QR Code Studio — Tanglaw II | JPIA DLSL",
  description:
    "Download high-resolution PNG/SVG QR codes and project full-screen QR signage for Tanglaw II.",
};

export default function QrPage() {
  const defaultBaseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const eventName = process.env.NEXT_PUBLIC_EVENT_NAME?.trim() || "Tanglaw II";
  const eventTagline =
    process.env.NEXT_PUBLIC_EVENT_TAGLINE?.trim() ||
    "Grounded in Grace, Aligned in Time";

  return (
    <>
      <SkyLanternBackdrop />
      <QrStudio
        defaultBaseUrl={defaultBaseUrl}
        eventName={eventName}
        eventTagline={eventTagline}
      />
    </>
  );
}
