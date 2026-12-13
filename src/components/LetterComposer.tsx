"use client";

import React, {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  addMonthsToDateString,
  formatDisplayDate,
  formatTimeHorizon,
  getConfiguredMaxYears,
  getManilaTodayString,
  getMaxDeliverDate,
  getMinDeliverDate,
} from "@/lib/dates";
import {
  isSchoolEmail,
  normalizeEmail,
  suggestCorrectedEmail,
} from "@/lib/email-guards";
import {
  DEFAULT_LETTER_SUBJECT,
  MAX_BODY_LENGTH,
  MIN_BODY_LENGTH,
} from "@/lib/validation";
import { ConfirmLetterModal } from "./ConfirmLetterModal";
import { RomanMeridianArc, TanglawTitlePlate } from "./LanternArtwork";
import { LanternSuccess } from "./LanternSuccess";
import styles from "./composer.module.css";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
        }
      ) => string;
      reset?: (widgetId: string) => void;
      remove?: (widgetId: string) => void;
    };
  }
}

const REFLECTION_PROMPTS = [
  "What grace or small miracle from this season are you most grateful for today?",
  "What do you hope your future self still holds onto when this letter arrives?",
  "Write a gentle encouragement for a season when your future self might feel tired.",
  "What prayer, dream, or milestone in your studies or career are you entrusting to time?",
  "If you are writing to someone else at Tanglaw II, what memory from today do you want them never to forget?",
];

type SocialChannelId = "facebook" | "instagram" | "tiktok" | "youtube";

const SOCIAL_CHANNELS: ReadonlyArray<{
  id: SocialChannelId;
  label: string;
  href: string;
  title: string;
}> = [
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/JPIADELASALLELIPA",
    title: "Facebook — /JPIADELASALLELIPA",
  },
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/kairosjpia/",
    title: "Instagram — @kairosjpia",
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: "https://www.tiktok.com/@kairos.jpia",
    title: "TikTok — @kairos.jpia",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/@jpia-dlslofficial8669",
    title: "YouTube — JPIA - DLSL Official",
  },
];

function SocialChannelIcon({ id }: { id: SocialChannelId }) {
  const sharedProps = {
    viewBox: "0 0 24 24",
    width: 15,
    height: 15,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: styles.socialIcon,
    "aria-hidden": true as const,
  };

  switch (id) {
    case "facebook":
      return (
        <svg {...sharedProps}>
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case "instagram":
      return (
        <svg {...sharedProps}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...sharedProps}>
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...sharedProps}>
          <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" />
          <polygon points="10,9.2 15.2,12 10,14.8" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

interface SavedReceipt {
  id: string;
  recipientEmail: string;
  deliverDate: string;
  deliverDateDisplay: string;
  deliverTimeDisplay: string;
}

interface LetterComposerProps {
  eventName: string;
  eventTagline: string;
  requirePasscode: boolean;
  turnstileSiteKey: string;
}

export function LetterComposer({
  eventName,
  eventTagline,
  requirePasscode,
  turnstileSiteKey,
}: LetterComposerProps) {
  const searchParams = useSearchParams();
  const kioskMode = searchParams.get("kiosk") === "1";

  const [dateLimits, setDateLimits] = useState<{
    today: string;
    minDate: string;
    maxDate: string;
    maxYears: number;
    sixMonths: string;
    oneYear: string;
    twoYears: string;
    fiveYears: string;
    tenYears: string;
  }>({
    today: "",
    minDate: "",
    maxDate: "",
    maxYears: 10,
    sixMonths: "",
    oneYear: "",
    twoYears: "",
    fiveYears: "",
    tenYears: "",
  });

  const [recipientEmail, setRecipientEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [deliverDate, setDeliverDate] = useState("");
  const [passcode, setPasscode] = useState("");
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");

  const [promptIdx, setPromptIdx] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SavedReceipt | null>(null);

  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetId = useRef<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const initDates = useCallback(() => {
    const now = new Date();
    const today = getManilaTodayString(now);
    const minDate = getMinDeliverDate(now);
    const maxYears = getConfiguredMaxYears();
    const maxDate = getMaxDeliverDate(now, maxYears);
    const sixMonths = addMonthsToDateString(today, 6);
    const oneYear = addMonthsToDateString(today, 12);
    const twoYears = addMonthsToDateString(today, 24);
    const fiveYears = addMonthsToDateString(today, 60);
    const tenYears = addMonthsToDateString(today, 120);

    startTransition(() => {
      setDateLimits({
        today,
        minDate,
        maxDate,
        maxYears,
        sixMonths: sixMonths <= maxDate ? sixMonths : maxDate,
        oneYear: oneYear <= maxDate ? oneYear : maxDate,
        twoYears: twoYears <= maxDate ? twoYears : "",
        fiveYears: fiveYears <= maxDate ? fiveYears : "",
        tenYears: tenYears <= maxDate ? tenYears : "",
      });
      setDeliverDate((prev) => prev || (oneYear <= maxDate ? oneYear : maxDate));
    });
  }, []);

  useEffect(() => {
    initDates();
  }, [initDates]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "";
    if (body.length > 0 && el.scrollHeight > el.clientHeight) {
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [body]);

  useEffect(() => {
    if (!turnstileSiteKey || receipt) return;
    const container = turnstileRef.current;
    if (!container) return;

    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || !window.turnstile || !turnstileRef.current) return;
      if (turnstileWidgetId.current) return;
      turnstileWidgetId.current = window.turnstile.render(turnstileRef.current, {
        sitekey: turnstileSiteKey,
        theme: "light",
        callback: (token: string) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => setTurnstileToken(""),
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]'
      );
      if (!existingScript) {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        document.head.appendChild(script);
      } else {
        existingScript.addEventListener("load", renderWidget);
      }
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetId.current && window.turnstile?.remove) {
        window.turnstile.remove(turnstileWidgetId.current);
        turnstileWidgetId.current = null;
      }
    };
  }, [turnstileSiteKey, receipt]);

  const normalizedRecipient = normalizeEmail(recipientEmail);
  const normalizedConfirm = normalizeEmail(confirmEmail);
  const emailSuggestion = useMemo(
    () => suggestCorrectedEmail(recipientEmail),
    [recipientEmail]
  );
  const schoolEmailDetected = useMemo(
    () => isSchoolEmail(recipientEmail),
    [recipientEmail]
  );
  const emailsMatch =
    normalizedRecipient.length > 0 &&
    normalizedConfirm.length > 0 &&
    normalizedRecipient === normalizedConfirm;
  const emailsMismatch =
    normalizedConfirm.length > 0 && normalizedRecipient !== normalizedConfirm;

  const wordCount = useMemo(() => {
    const trimmed = body.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [body]);

  const deliveryHorizon = useMemo(
    () =>
      deliverDate && dateLimits.today
        ? formatTimeHorizon(deliverDate, dateLimits.today)
        : "",
    [deliverDate, dateLimits.today]
  );

  const handleCyclePrompt = () => {
    setPromptIdx((prev) =>
      prev === null ? 0 : (prev + 1) % REFLECTION_PROMPTS.length
    );
  };

  const handleApplySuggestion = (suggested: string) => {
    setRecipientEmail(suggested);
    if (!confirmEmail || normalizedConfirm === normalizedRecipient) {
      setConfirmEmail(suggested);
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.recipientEmail;
      delete next.confirmEmail;
      return next;
    });
  };

  const validateBeforeReview = (): boolean => {
    const errors: Record<string, string> = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedRecipient)) {
      errors.recipientEmail = "Please enter a valid recipient email address.";
    }
    if (!emailPattern.test(normalizedConfirm)) {
      errors.confirmEmail = "Please re-type the recipient email address.";
    } else if (normalizedRecipient !== normalizedConfirm) {
      errors.confirmEmail =
        "Email addresses do not match. Please double-check both fields.";
    }

    const trimmedBody = body.trim();
    if (trimmedBody.length < MIN_BODY_LENGTH) {
      errors.body = `Please write at least ${MIN_BODY_LENGTH} characters in your letter.`;
    } else if (trimmedBody.length > MAX_BODY_LENGTH) {
      errors.body = `Your letter must be ${MAX_BODY_LENGTH.toLocaleString()} characters or fewer.`;
    }

    if (!deliverDate) {
      errors.deliverDate = "Please pick a delivery date.";
    } else if (dateLimits.minDate && deliverDate < dateLimits.minDate) {
      errors.deliverDate = `Choose a date on or after ${dateLimits.minDate}.`;
    } else if (dateLimits.maxDate && deliverDate > dateLimits.maxDate) {
      errors.deliverDate = `Choose a date on or before ${dateLimits.maxDate}.`;
    }

    if (requirePasscode && !passcode.trim()) {
      errors.passcode = "Please enter the event passcode.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleReviewClick = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (validateBeforeReview()) {
      setModalOpen(true);
    }
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: normalizedRecipient,
          confirmEmail: normalizedConfirm,
          senderName: senderName.trim(),
          subject: subject.trim(),
          body: body.trim(),
          deliverDate,
          manualConfirmed: true,
          passcode: passcode.trim(),
          turnstileToken,
          website,
        }),
      });

      const data = (await res.json()) as {
        id?: string;
        recipientEmail?: string;
        deliverDate?: string;
        deliverDateDisplay?: string;
        deliverTimeDisplay?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!res.ok || !data.id) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setServerError(
          data.error || "Could not schedule your letter. Please check your inputs."
        );
        if (turnstileWidgetId.current && window.turnstile?.reset) {
          window.turnstile.reset(turnstileWidgetId.current);
          setTurnstileToken("");
        }
        return;
      }

      setModalOpen(false);
      setReceipt({
        id: data.id,
        recipientEmail: data.recipientEmail || normalizedRecipient,
        deliverDate: data.deliverDate || deliverDate,
        deliverDateDisplay:
          data.deliverDateDisplay || formatDisplayDate(deliverDate),
        deliverTimeDisplay: data.deliverTimeDisplay || "8:00 AM PHT",
      });
    } catch {
      setServerError(
        "Network error while sending. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = useCallback(() => {
    setRecipientEmail("");
    setConfirmEmail("");
    setSenderName("");
    setSubject("");
    setBody("");
    setPasscode("");
    setWebsite("");
    setTurnstileToken("");
    setFieldErrors({});
    setServerError(null);
    setModalOpen(false);
    setReceipt(null);
    setPromptIdx(null);
    setDeliverDate(dateLimits.oneYear || dateLimits.minDate || "");
  }, [dateLimits.minDate, dateLimits.oneYear]);

  const presets = [
    { shortLabel: "6M", fullLabel: "6 Months", value: dateLimits.sixMonths },
    { shortLabel: "1Y", fullLabel: "1 Year", value: dateLimits.oneYear },
    { shortLabel: "2Y", fullLabel: "2 Years", value: dateLimits.twoYears },
    { shortLabel: "5Y", fullLabel: "5 Years", value: dateLimits.fiveYears },
    { shortLabel: "10Y", fullLabel: "10 Years", value: dateLimits.tenYears },
  ].filter((item, idx, arr) => {
    if (!item.value) return false;
    return arr.findIndex((other) => other.value === item.value) === idx;
  });

  return (
    <div className={styles.shell}>
      <header className={styles.heroCrown}>
        <div className={styles.meridianWrap}>
          <RomanMeridianArc className={styles.meridianSvg} />
        </div>

        <TanglawTitlePlate
          eventName={eventName}
          variant="hero"
          headingLevel="h1"
          className={styles.titlePlateWrap}
        />

        <p className={styles.tagline}>{eventTagline}</p>
        <p className={styles.intro}>
          Write to your future self or someone dear—sealed privately and
          delivered right on time.
        </p>

        {kioskMode ? (
          <span className={styles.kioskBadge}>
            Booth Kiosk · Resets automatically after each letter
          </span>
        ) : null}
      </header>

      <main className={styles.folioSpread}>
        {receipt ? (
          <LanternSuccess
            recipientEmail={receipt.recipientEmail}
            deliverDate={receipt.deliverDate}
            deliverDateDisplay={receipt.deliverDateDisplay}
            deliverTimeDisplay={receipt.deliverTimeDisplay}
            kioskMode={kioskMode}
            onReset={handleReset}
          />
        ) : (
          <form onSubmit={handleReviewClick} noValidate className={styles.folioGrid}>
            {/* Left Dispatch Slip: Correspondence & Arrival Postmark */}
            <aside className={styles.dispatchColumn} aria-label="Recipient and delivery schedule">
              <div className={styles.dispatchGroup}>
                <h2 className={styles.folioSectionHeading}>Correspondence</h2>

                <div className={styles.field}>
                  <label htmlFor="recipient-email" className={styles.label}>
                    To
                  </label>
                  <input
                    id="recipient-email"
                    name="recipientEmail"
                    type="email"
                    autoComplete="email"
                    placeholder="yourname@gmail.com"
                    className={`${styles.ruleInput} ${
                      fieldErrors.recipientEmail ? styles.ruleInputError : ""
                    }`}
                    value={recipientEmail}
                    onChange={(e) => {
                      setRecipientEmail(e.target.value);
                      if (fieldErrors.recipientEmail) {
                        setFieldErrors((p) => ({ ...p, recipientEmail: "" }));
                      }
                    }}
                    required
                  />
                  {fieldErrors.recipientEmail ? (
                    <div className={styles.noticeError}>
                      {fieldErrors.recipientEmail}
                    </div>
                  ) : null}
                </div>

                <div className={styles.field}>
                  <label htmlFor="confirm-email" className={styles.label}>
                    Confirm Email{" "}
                    <span className={styles.optional}>(type again)</span>
                  </label>
                  <input
                    id="confirm-email"
                    name="confirmEmail"
                    type="email"
                    autoComplete="off"
                    placeholder="re-type email to double-check"
                    className={`${styles.ruleInput} ${
                      fieldErrors.confirmEmail || emailsMismatch
                        ? styles.ruleInputError
                        : ""
                    }`}
                    value={confirmEmail}
                    onChange={(e) => {
                      setConfirmEmail(e.target.value);
                      if (fieldErrors.confirmEmail) {
                        setFieldErrors((p) => ({ ...p, confirmEmail: "" }));
                      }
                    }}
                    required
                  />
                  {fieldErrors.confirmEmail ? (
                    <div className={styles.noticeError}>
                      {fieldErrors.confirmEmail}
                    </div>
                  ) : null}
                </div>

                {emailSuggestion ? (
                  <div className={styles.noticeTip}>
                    <span>
                      Did you mean <strong>{emailSuggestion}</strong>?
                    </span>
                    <button
                      type="button"
                      className={styles.inlineFixBtn}
                      onClick={() => handleApplySuggestion(emailSuggestion)}
                    >
                      Use {emailSuggestion}
                    </button>
                  </div>
                ) : null}

                {schoolEmailDetected ? (
                  <div className={styles.noticeWarn}>
                    <span>
                      <strong>School email detected:</strong> Use a personal{" "}
                      <code>@gmail.com</code> instead of <code>@dlsl.edu.ph</code>{" "}
                      so your letter still reaches you after graduation.
                    </span>
                  </div>
                ) : null}

                {emailsMismatch && !fieldErrors.confirmEmail ? (
                  <div className={styles.noticeError}>
                    Emails do not match yet. Please check both fields.
                  </div>
                ) : null}

                {emailsMatch && !emailSuggestion ? (
                  <div className={styles.noticeMatch}>
                    Confirmed: <strong>{normalizedRecipient}</strong>
                  </div>
                ) : null}

                <div className={styles.field}>
                  <label htmlFor="sender-name" className={styles.label}>
                    From <span className={styles.optional}>(optional)</span>
                  </label>
                  <input
                    id="sender-name"
                    name="senderName"
                    type="text"
                    maxLength={80}
                    placeholder="Your name, or Past Self"
                    className={styles.ruleInput}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.postmarkSection}>
                <h2 className={styles.folioSectionHeading}>Arrival Postmark</h2>

                <div
                  className={styles.horizonRuler}
                  role="group"
                  aria-label="Quick delivery horizons"
                >
                  {presets.map((preset) => {
                    const isActive = deliverDate === preset.value;
                    return (
                      <button
                        key={preset.shortLabel}
                        type="button"
                        aria-pressed={isActive}
                        aria-label={`${preset.fullLabel} (${formatDisplayDate(preset.value)})`}
                        className={`${styles.horizonStop} ${
                          isActive ? styles.horizonStopActive : ""
                        }`}
                        onClick={() => {
                          setDeliverDate(preset.value);
                          if (fieldErrors.deliverDate) {
                            setFieldErrors((p) => ({ ...p, deliverDate: "" }));
                          }
                        }}
                      >
                        {preset.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <div className={styles.field}>
                  <label htmlFor="deliver-date" className={styles.label}>
                    Delivery Date{" "}
                    <span className={styles.optional}>
                      (up to {dateLimits.maxYears}{" "}
                      {dateLimits.maxYears === 1 ? "year" : "years"} ahead)
                    </span>
                  </label>
                  <div
                    className={`${styles.dateTrigger} ${
                      fieldErrors.deliverDate ? styles.dateTriggerError : ""
                    }`}
                  >
                    <span className={styles.dateDisplayValue}>
                      {deliverDate
                        ? formatDisplayDate(deliverDate)
                        : "Choose a date"}
                    </span>
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className={styles.dateCalendarIcon}
                    >
                      <rect x="3" y="4.5" width="18" height="16.5" rx="2" />
                      <line x1="16" y1="2.5" x2="16" y2="6.5" />
                      <line x1="8" y1="2.5" x2="8" y2="6.5" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <input
                      id="deliver-date"
                      name="deliverDate"
                      type="date"
                      min={dateLimits.minDate || undefined}
                      max={dateLimits.maxDate || undefined}
                      className={styles.nativeDateOverlay}
                      value={deliverDate}
                      onClick={(e) => {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {}
                      }}
                      onChange={(e) => {
                        setDeliverDate(e.target.value);
                        if (fieldErrors.deliverDate) {
                          setFieldErrors((p) => ({ ...p, deliverDate: "" }));
                        }
                      }}
                      required
                    />
                  </div>
                  {deliverDate ? (
                    <p className={styles.arrivalMeta}>
                      Arrives at 8:00 AM PHT
                      {deliveryHorizon ? ` · ${deliveryHorizon}` : ""}
                    </p>
                  ) : null}
                  {fieldErrors.deliverDate ? (
                    <div className={styles.noticeError}>
                      {fieldErrors.deliverDate}
                    </div>
                  ) : null}
                </div>

                {requirePasscode ? (
                  <div className={styles.field}>
                    <label htmlFor="event-passcode" className={styles.label}>
                      Event Passcode
                    </label>
                    <input
                      id="event-passcode"
                      name="passcode"
                      type="text"
                      placeholder="Ask a JPIA officer for the code"
                      className={`${styles.ruleInput} ${
                        fieldErrors.passcode ? styles.ruleInputError : ""
                      }`}
                      value={passcode}
                      onChange={(e) => {
                        setPasscode(e.target.value);
                        if (fieldErrors.passcode) {
                          setFieldErrors((p) => ({ ...p, passcode: "" }));
                        }
                      }}
                    />
                    {fieldErrors.passcode ? (
                      <div className={styles.noticeError}>
                        {fieldErrors.passcode}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {turnstileSiteKey ? (
                  <div className={styles.turnstileWrap} ref={turnstileRef} />
                ) : null}
              </div>
            </aside>

            {/* Right Letter Sheet: Subject, Prompt & Message Body */}
            <div className={styles.sheetColumn}>
              <div className={styles.sheetTopBar}>
                <h2 className={styles.folioSectionHeading} style={{ marginBottom: 0 }}>
                  Your Letter
                </h2>
                <button
                  id="reflection-prompt-btn"
                  type="button"
                  className={styles.promptLinkBtn}
                  onClick={handleCyclePrompt}
                >
                  {promptIdx === null ? "Guiding question" : "Next question"}
                </button>
              </div>

              <div className={styles.field}>
                <label htmlFor="letter-subject" className={styles.label}>
                  Subject <span className={styles.optional}>(optional)</span>
                </label>
                <input
                  id="letter-subject"
                  name="subject"
                  type="text"
                  maxLength={140}
                  placeholder={DEFAULT_LETTER_SUBJECT}
                  className={styles.subjectRule}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              {promptIdx !== null ? (
                <div className={styles.promptBox}>
                  <p className={styles.promptQuote}>
                    {REFLECTION_PROMPTS[promptIdx]}
                  </p>
                  <button
                    type="button"
                    className={styles.promptDismissBtn}
                    aria-label="Hide guiding question"
                    onClick={() => setPromptIdx(null)}
                  >
                    &times;
                  </button>
                </div>
              ) : null}

              <div className={styles.letterField}>
                <label htmlFor="letter-body" className="sr-only">
                  Your future letter message
                </label>
                <textarea
                  ref={textareaRef}
                  id="letter-body"
                  name="body"
                  maxLength={MAX_BODY_LENGTH}
                  placeholder="Dear Future Me,&#10;&#10;Right now at Tanglaw II, I am grateful for..."
                  className={`${styles.textarea} ${
                    fieldErrors.body ? styles.textareaError : ""
                  }`}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    if (fieldErrors.body) {
                      setFieldErrors((p) => ({ ...p, body: "" }));
                    }
                  }}
                  required
                />
                <div className={styles.metaRow}>
                  <span>
                    {wordCount.toLocaleString()}{" "}
                    {wordCount === 1 ? "word" : "words"}
                  </span>
                  {body.length >= Math.floor(MAX_BODY_LENGTH * 0.8) ? (
                    <span
                      className={
                        body.length >= MAX_BODY_LENGTH
                          ? styles.charLimitWarn
                          : undefined
                      }
                    >
                      {body.length.toLocaleString()} /{" "}
                      {MAX_BODY_LENGTH.toLocaleString()} characters
                    </span>
                  ) : null}
                </div>
                {fieldErrors.body ? (
                  <div className={styles.noticeError}>{fieldErrors.body}</div>
                ) : null}
              </div>

              {/* Honeypot field against simple automated bots */}
              <div className={styles.honeypot} aria-hidden="true">
                <label htmlFor="website-honeypot">Website</label>
                <input
                  id="website-honeypot"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className={styles.submitBar}>
                <p className={styles.helperCaption}>
                  You will review the email address and postmark one last time
                  before sealing.
                </p>
                <button
                  id="review-letter-btn"
                  type="submit"
                  className={styles.primaryBtn}
                >
                  Review &amp; Seal Letter
                </button>
              </div>
            </div>
          </form>
        )}
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerIdentity}>
          <div className={styles.footerMarks}>
            <Image
              src="/art/jpia-dlsl-crest.png"
              alt="JPIA De La Salle Lipa"
              width={42}
              height={42}
              loading="eager"
              className={styles.footerCrest}
            />
            <span className={styles.footerMarkDivider} aria-hidden="true" />
            <Image
              src="/art/kairos-jpia-logo.png"
              alt="KAIROS JPIA — In Time, With Grace"
              width={88}
              height={61}
              loading="eager"
              className={styles.footerKairos}
            />
          </div>
          <div className={styles.footerIdentityCopy}>
            <p className={styles.footerOrg}>
              Junior Philippine Institute of Accountants
            </p>
            <p className={styles.footerChapter}>
              De La Salle Lipa Local Chapter
            </p>
          </div>
        </div>
        {kioskMode ? (
          <ul
            className={styles.footerSocials}
            aria-label="JPIA DLSL Social Channels"
          >
            {SOCIAL_CHANNELS.map((channel) => (
              <li
                key={channel.id}
                className={`${styles.socialLink} ${styles.socialStatic}`}
                title={channel.title}
              >
                <SocialChannelIcon id={channel.id} />
                <span>{channel.label}</span>
              </li>
            ))}
          </ul>
        ) : (
          <nav
            className={styles.footerSocials}
            aria-label="JPIA DLSL Social Channels"
          >
            {SOCIAL_CHANNELS.map((channel) => (
              <a
                key={channel.id}
                href={channel.href}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label={channel.title}
                title={channel.title}
              >
                <SocialChannelIcon id={channel.id} />
                <span>{channel.label}</span>
              </a>
            ))}
          </nav>
        )}
      </footer>

      {modalOpen ? (
        <ConfirmLetterModal
          open={modalOpen}
          recipientEmail={normalizedRecipient}
          senderName={senderName}
          subject={subject}
          body={body}
          deliverDate={deliverDate}
          submitting={submitting}
          serverError={serverError}
          onClose={() => setModalOpen(false)}
          onConfirmSubmit={handleConfirmSubmit}
        />
      ) : null}
    </div>
  );
}
