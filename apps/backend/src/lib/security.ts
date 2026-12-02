const SENSITIVE_KEYS = new Set([
  "full_name",
  "name",
  "email",
  "phone",
  "address",
  "notes",
  "payment_reference",
  "payment_authorization_url",
  "payment_access_code",
  "authorization_url",
  "access_code",
  "token",
  "secret",
  "password",
]);

export function redactForLog(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactForLog);
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      SENSITIVE_KEYS.has(key.toLowerCase()) ? "[REDACTED]" : redactForLog(entry),
    ]),
  );
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === "string" &&
    value.length <= 254 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
}

export function isSafeId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}
