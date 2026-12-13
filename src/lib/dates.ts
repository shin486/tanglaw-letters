const MANILA_TIMEZONE = "Asia/Manila";

const manilaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: MANILA_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const displayDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
  year: "numeric",
});

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function parseDateParts(
  dateStr: string
): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [yStr, mStr, dStr] = dateStr.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function isValidDateString(dateStr: string): boolean {
  return parseDateParts(dateStr) !== null;
}

export function getManilaTodayString(now: Date = new Date()): string {
  const formatted = manilaDateFormatter.format(now);
  if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
    return formatted;
  }
  // Defensive fallback using UTC+8 offset
  const manilaMs = now.getTime() + 8 * 60 * 60 * 1000;
  const d = new Date(manilaMs);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function addMonthsToDateString(dateStr: string, months: number): string {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }

  const zeroBasedTargetMonth = parts.year * 12 + (parts.month - 1) + months;
  const targetYear = Math.floor(zeroBasedTargetMonth / 12);
  const targetMonthIndex = ((zeroBasedTargetMonth % 12) + 12) % 12;

  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, targetMonthIndex + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(parts.day, lastDayOfTargetMonth);

  return `${targetYear}-${pad2(targetMonthIndex + 1)}-${pad2(clampedDay)}`;
}

export const MAX_DELIVERY_YEARS_LIMIT = 10;

export function getConfiguredMaxYears(): number {
  const raw = Number(
    process.env.NEXT_PUBLIC_MAX_DELIVERY_YEARS ??
      String(MAX_DELIVERY_YEARS_LIMIT)
  );
  if (!Number.isFinite(raw) || raw < 1) {
    return MAX_DELIVERY_YEARS_LIMIT;
  }
  return Math.min(Math.floor(raw), MAX_DELIVERY_YEARS_LIMIT);
}

export function getMinDeliverDate(now: Date = new Date()): string {
  return addDaysToDateString(getManilaTodayString(now), 1);
}

export function getMaxDeliverDate(
  now: Date = new Date(),
  maxYears: number = getConfiguredMaxYears()
): string {
  const safeYears = Math.max(1, Math.floor(maxYears));
  return addMonthsToDateString(getManilaTodayString(now), safeYears * 12);
}

/**
 * 8:00 AM PHT (Asia/Manila, UTC+8) corresponds to 00:00:00.000Z on the same calendar date.
 */
export function computeDeliverAtUtc(deliverDate: string): Date {
  if (!isValidDateString(deliverDate)) {
    throw new Error(`Invalid delivery date: ${deliverDate}`);
  }
  return new Date(`${deliverDate}T00:00:00.000Z`);
}

export function formatDisplayDate(deliverDate: string): string {
  if (!isValidDateString(deliverDate)) {
    return deliverDate;
  }
  return displayDateFormatter.format(new Date(`${deliverDate}T12:00:00.000Z`));
}

export function formatTimeHorizon(
  deliverDate: string,
  todayDate: string = getManilaTodayString()
): string {
  const start = parseDateParts(todayDate);
  const end = parseDateParts(deliverDate);
  if (!start || !end) {
    return "";
  }

  const startMs = Date.UTC(start.year, start.month - 1, start.day);
  const endMs = Date.UTC(end.year, end.month - 1, end.day);
  const totalDays = Math.round((endMs - startMs) / 86_400_000);

  if (totalDays <= 0) {
    return "";
  }
  if (totalDays === 1) {
    return "tomorrow";
  }

  let totalMonths = (end.year - start.year) * 12 + (end.month - start.month);
  if (addMonthsToDateString(todayDate, totalMonths) > deliverDate) {
    totalMonths -= 1;
  }

  if (totalMonths <= 0) {
    return `${totalDays} days from today`;
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years > 0 && months === 0) {
    return `${years} ${years === 1 ? "year" : "years"} from today`;
  }
  if (years === 0 && months > 0) {
    return `${months} ${months === 1 ? "month" : "months"} from today`;
  }
  return `${years} ${years === 1 ? "year" : "years"}, ${months} ${
    months === 1 ? "month" : "months"
  } from today`;
}

export function formatElapsedTime(
  writtenDate: string,
  deliverDate: string = getManilaTodayString()
): string {
  const start = parseDateParts(writtenDate);
  const end = parseDateParts(deliverDate);
  if (!start || !end) {
    return "";
  }

  const startMs = Date.UTC(start.year, start.month - 1, start.day);
  const endMs = Date.UTC(end.year, end.month - 1, end.day);
  const totalDays = Math.round((endMs - startMs) / 86_400_000);

  if (totalDays <= 0) {
    return "";
  }
  if (totalDays === 1) {
    return "yesterday";
  }

  let totalMonths = (end.year - start.year) * 12 + (end.month - start.month);
  if (addMonthsToDateString(writtenDate, totalMonths) > deliverDate) {
    totalMonths -= 1;
  }

  if (totalMonths <= 0) {
    return `${totalDays} days ago`;
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years > 0 && months === 0) {
    return `${years} ${years === 1 ? "year" : "years"} ago`;
  }
  if (years === 0 && months > 0) {
    return `${months} ${months === 1 ? "month" : "months"} ago`;
  }
  return `${years} ${years === 1 ? "year" : "years"} and ${months} ${
    months === 1 ? "month" : "months"
  } ago`;
}
