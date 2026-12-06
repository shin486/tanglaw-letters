export interface TurnstileVerificationResult {
  ok: boolean;
  skipped: boolean;
  error?: string;
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    return { ok: true, skipped: true };
  }

  if (!token) {
    return {
      ok: false,
      skipped: false,
      error: "Please complete the human verification check before submitting.",
    };
  }

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: token,
    });
    if (remoteIp && remoteIp !== "unknown") {
      body.set("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        skipped: false,
        error: "Human verification service is temporarily unavailable.",
      };
    }

    const data = (await res.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (!data.success) {
      return {
        ok: false,
        skipped: false,
        error: "Verification expired or failed. Please try again.",
      };
    }

    return { ok: true, skipped: false };
  } catch {
    return {
      ok: false,
      skipped: false,
      error: "Could not verify security challenge. Please retry.",
    };
  }
}
