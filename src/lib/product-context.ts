/**
 * Which pages are about something to buy, and what to call it.
 *
 * The phone and WhatsApp links, the mobile bar and the click events all need to
 * know two things about the page the visitor is on: whether it is a product page
 * at all, and the name of the product. Kept as plain functions so the rules can
 * be tested without a browser.
 */

/** Pages a paid click lands on, and the product pages under /products. */
const PRODUCT_PATH =
  /^\/(global|products\/[^/]+|microsoft(-[a-z0-9-]+)?(\/[^/]+)?|windows-server|sql-server|office(-[a-z0-9-]+)?|adobe(-[a-z0-9-]+)?|autocad|autodesk(-[a-z0-9-]+)?|revit|maya|fusion(-360)?|aec-collection|zoho(-[a-z0-9-]+)?|dynamics-365|azure|enterprise-it-hardware|corporate-it-solutions)\/?$/;

export function isProductPath(pathname: string | null | undefined): boolean {
  return PRODUCT_PATH.test(pathname ?? "");
}

/**
 * Whether the INR / USD / AED selector makes sense on this page.
 *
 * The selector converts the catalogue's own prices (cards, grids, the product
 * page). A landing page such as /microsoft-365 also states its prices in copy —
 * the quick answer, the plan cards, the FAQ — in rupees, and those do not follow
 * the selector. Offering a currency the page text then ignores is worse than not
 * offering it, so it is hidden on those pages and kept wherever every price on the
 * page converts.
 */
export function currencySwitcherApplies(pathname: string | null | undefined): boolean {
  const path = pathname ?? "";
  // The international page quotes in USD or AED on request and shows no price at all.
  if (path === "/global") return false;
  if (path === "/products" || path.startsWith("/products/")) return true;
  return !isProductPath(path);
}

const KNOWN_NAMES: Record<string, string> = {
  global: "Microsoft, Adobe and Autodesk licences",
  "microsoft-365": "Microsoft 365",
  microsoft: "Microsoft software",
  "windows-server": "Windows Server",
  "sql-server": "SQL Server",
  adobe: "Adobe",
  autocad: "AutoCAD",
  autodesk: "Autodesk",
  revit: "Revit",
  maya: "Maya",
  "fusion-360": "Fusion",
  "aec-collection": "AEC Collection",
  "dynamics-365": "Dynamics 365",
  "adobe-licensing": "Adobe",
  "autodesk-licensing": "Autodesk",
  "enterprise-it-hardware": "IT hardware",
  "corporate-it-solutions": "IT solutions",
};

const ACRONYMS = new Map([
  ["cad", "CAD"],
  ["aec", "AEC"],
  ["sql", "SQL"],
  ["cal", "CAL"],
  ["rds", "RDS"],
  ["ltsc", "LTSC"],
  ["e3", "E3"],
  ["e5", "E5"],
  ["e1", "E1"],
  ["f3", "F3"],
  ["365", "365"],
]);

/** "microsoft-365-business-basic" → "Microsoft 365 Business Basic". */
export function humaniseSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => ACRONYMS.get(word) ?? word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** A name for the page's product, from its address alone. A product page may do better. */
export function productNameFor(pathname: string | null | undefined): string {
  const path = (pathname ?? "").replace(/\/+$/, "");
  const segments = path.split("/").filter(Boolean);
  if (segments[0] === "products" && segments[1]) return humaniseSlug(segments[1]);
  const first = segments[0] ?? "";
  if (segments.length === 2 && first === "microsoft-365") return `Microsoft 365 ${humaniseSlug(segments[1]!)}`;
  return KNOWN_NAMES[first] ?? (first ? humaniseSlug(first) : "your products");
}

/** Digits only, with the country code: "+91 97114 92098" or "9711492098" → "919711492098". */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits.length >= 11 ? digits : null;
}

/** Named in the prefilled message so sales can see which page the chat started from. */
export const WHATSAPP_SITE_HOST = "techzoidtechnologies.com";

/**
 * `wa.me` link with the message already typed. With `pagePath` the message ends
 * "(from techzoidtechnologies.com/products/autocad)" — the path only, never a
 * query string, so nothing the visitor arrived with is repeated into a chat.
 */
export function whatsappHref(
  phone: string | null | undefined,
  product: string,
  pagePath?: string | null,
): string | null {
  const number = whatsappNumber(phone);
  if (!number) return null;
  const path = (pagePath ?? "").split(/[?#]/)[0] ?? "";
  const from = path.startsWith("/") ? ` (from ${WHATSAPP_SITE_HOST}${path === "/" ? "" : path})` : "";
  const message = `Hi TechZoid, I'd like a quote for ${product}${from}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function telHref(phone: string | null | undefined): string | null {
  const compact = String(phone ?? "").replace(/[^+\d]/g, "");
  return compact.length >= 6 ? `tel:${compact}` : null;
}
