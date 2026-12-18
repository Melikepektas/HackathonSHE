/**
 * University email validation. Allowed domains are configurable via
 * EXPO_PUBLIC_UNIVERSITY_EMAIL_DOMAINS (comma separated), e.g. "edu.tr,university.edu".
 * A domain entry matches the exact domain and any subdomain (student.university.edu).
 * An empty list means "any domain" (useful for local demos).
 */
export function parseDomains(raw: string | undefined | null): string[] {
  return (raw ?? '')
    .split(',')
    .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
    .filter(Boolean);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function isUniversityEmail(email: string, allowedDomains: string[]): boolean {
  if (!isValidEmail(email)) return false;
  if (allowedDomains.length === 0) return true;
  const domain = email.trim().toLowerCase().split('@')[1];
  return allowedDomains.some((d) => domain === d || domain.endsWith(`.${d}`));
}

/** Min 8 chars, at least one letter and one number. */
export function isStrongPassword(pw: string): boolean {
  return pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
}
