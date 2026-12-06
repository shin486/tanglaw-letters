const DOMAIN_TYPO_MAP: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmaul.com": "gmail.com",
  "gimail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.ph": "gmail.com",
  "gmail.com.ph": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "outlok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "hotmial.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "icloud.con": "icloud.com",
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function suggestEmailDomain(email: string): string | null {
  const normalized = normalizeEmail(email);
  const atIdx = normalized.lastIndexOf("@");
  if (atIdx <= 0) {
    return null;
  }
  const domain = normalized.slice(atIdx + 1);
  return DOMAIN_TYPO_MAP[domain] ?? null;
}

export function suggestCorrectedEmail(email: string): string | null {
  const normalized = normalizeEmail(email);
  const atIdx = normalized.lastIndexOf("@");
  if (atIdx <= 0) {
    return null;
  }
  const local = normalized.slice(0, atIdx);
  const domain = normalized.slice(atIdx + 1);
  const fixedDomain = DOMAIN_TYPO_MAP[domain];
  if (!fixedDomain) {
    return null;
  }
  return `${local}@${fixedDomain}`;
}

export function isSchoolEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  const atIdx = normalized.lastIndexOf("@");
  if (atIdx <= 0) {
    return false;
  }
  const domain = normalized.slice(atIdx + 1);
  return (
    domain === "dlsl.edu.ph" ||
    domain.endsWith(".edu.ph") ||
    domain.endsWith(".edu") ||
    domain.endsWith(".ac.ph") ||
    domain.includes(".ac.")
  );
}
