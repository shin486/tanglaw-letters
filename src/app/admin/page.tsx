import React from "react";
import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { SkyLanternBackdrop } from "@/components/LanternArtwork";

export const metadata: Metadata = {
  title: "Organizer Admin — Tanglaw II | JPIA DLSL",
  description:
    "Privacy-safe organizer dashboard for Tanglaw II letter counts, delivery schedule, and typo fixes.",
};

export default function AdminPage() {
  const eventName = process.env.NEXT_PUBLIC_EVENT_NAME?.trim() || "Tanglaw II";

  return (
    <>
      <SkyLanternBackdrop />
      <AdminDashboard eventName={eventName} />
    </>
  );
}
