/**
 * Indian mobile numbers as "+91 XXXXXXXXXX".
 *
 * A bare ten-digit number, or one written "91…" / "+91…" with any spacing, is
 * shown as `+91 ` and the ten digits. Anything else — a landline with an area
 * code, an overseas number, free text — is returned as typed, because guessing
 * at a number this function does not recognise would be inventing one.
 */
export function formatIndianPhone<T extends string | null | undefined>(value: T): T {
  if (!value) return value;
  const compact = value.replace(/[\s\-().]/g, "");
  const match = /^(?:\+?91)?([6-9]\d{9})$/.exec(compact);
  return (match ? `+91 ${match[1]}` : value) as T;
}
