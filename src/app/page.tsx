import React, { Suspense } from "react";
import { SkyLanternBackdrop } from "@/components/LanternArtwork";
import { LetterComposer } from "@/components/LetterComposer";

export default function HomePage() {
  const eventName = process.env.NEXT_PUBLIC_EVENT_NAME?.trim() || "Tanglaw II";
  const eventTagline =
    process.env.NEXT_PUBLIC_EVENT_TAGLINE?.trim() ||
    "Grounded in Grace, Aligned in Time";
  const requirePasscode =
    process.env.NEXT_PUBLIC_REQUIRE_PASSCODE?.trim().toLowerCase() === "true";
  const turnstileSiteKey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

  return (
    <>
      <SkyLanternBackdrop />
      <Suspense
        fallback={
          <div
            style={{
              maxWidth: "780px",
              margin: "3rem auto",
              padding: "2rem",
              textAlign: "center",
              color: "#f8f1e1",
            }}
          >
            Preparing the Tanglaw II letter desk…
          </div>
        }
      >
        <LetterComposer
          eventName={eventName}
          eventTagline={eventTagline}
          requirePasscode={requirePasscode}
          turnstileSiteKey={turnstileSiteKey}
        />
      </Suspense>
    </>
  );
}
