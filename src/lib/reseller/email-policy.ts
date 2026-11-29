/**
 * Which addresses count as an "official" business email.
 *
 * The one-time code proves that an applicant can read an address. It does not
 * prove the address belongs to the company, and a reseller's official address
 * is where order updates, payment notices and Microsoft-related messages go. A
 * personal mailbox or a throwaway one is the wrong place for those, and the
 * usual first sign of a fraudulent application. So the address must be on a
 * domain the business controls: free webmail and disposable providers are
 * refused outright, and a domain that does not match the website given is
 * flagged for staff rather than refused (plenty of real businesses mail from a
 * different domain than they publish).
 *
 * The lists are deliberately short and obvious, not exhaustive: they stop the
 * careless case, and the code, the registry check and the domain check staff do
 * handle the rest.
 */

const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.co.uk", "yahoo.in", "ymail.com", "rocketmail.com",
  "hotmail.com", "hotmail.co.uk", "outlook.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com",
  "aol.com", "proton.me", "protonmail.com", "pm.me", "gmx.com", "gmx.net", "mail.com", "yandex.com", "yandex.ru",
  "rediffmail.com", "zohomail.com", "zohomail.in", "tutanota.com", "fastmail.com", "qq.com", "163.com", "126.com", "naver.com",
]);

const DISPOSABLE = new Set([
  "mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com", "temp-mail.org", "yopmail.com", "trashmail.com",
  "throwawaymail.com", "getnada.com", "maildrop.cc", "sharklasers.com", "dispostable.com", "fakeinbox.com", "mailnesia.com",
]);

export function emailDomain(email: string | null | undefined): string | null {
  const at = (email ?? "").trim().toLowerCase().split("@");
  return at.length === 2 && at[1] ? at[1] : null;
}

/** A website's registrable-ish host, without scheme, www or path. */
export function websiteHost(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export type EmailVerdict = { ok: true } | { ok: false; error: string };

/** Whether this address may be used as the official email at all. */
export function officialEmailVerdict(email: string): EmailVerdict {
  const domain = emailDomain(email);
  if (!domain) return { ok: false, error: "Enter a valid email address." };
  if (FREE_MAIL.has(domain)) return { ok: false, error: "Please use your company email address. Personal webmail addresses cannot be used as the official email." };
  if (DISPOSABLE.has(domain)) return { ok: false, error: "Temporary email addresses cannot be used. Please use your company email address." };
  return { ok: true };
}

/** True when the address and the website clearly belong to different domains. */
export function domainMismatch(email: string | null | undefined, website: string | null | undefined): boolean {
  const mail = emailDomain(email);
  const host = websiteHost(website);
  if (!mail || !host) return false;
  return !(mail === host || mail.endsWith(`.${host}`) || host.endsWith(`.${mail}`));
}
