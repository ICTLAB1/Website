/**
 * Which site this request is for, decided by the host and nothing else.
 *
 * One codebase serves two sites. techzoidtechnologies.com is the Indian site and is the default for
 * every host that is not the UAE one, so a new host, a preview URL or localhost can never accidentally
 * become the UAE site. techzoid.ae is the UAE site.
 *
 * No server-only imports here: the request proxy and client code use it too.
 */
export type Region = "IN" | "AE";

import { UAE_HARDWARE_BRAND_SLUGS } from "@/lib/catalogue/uae-hardware";

export const INDIA_ORIGIN = "https://techzoidtechnologies.com";

/** The Indian sales WhatsApp number (+91 97114 92098), digits only with the country code, as wa.me wants it. */
export const INDIA_WHATSAPP_DIGITS = "919711492098";

/** The UAE site's canonical origin. Always https, always the bare domain (www redirects to it). */
export const UAE_ORIGIN = "https://techzoid.ae";

/**
 * The UAE pages that were once served on the Indian site under `/ae`, and the address each has on techzoid.ae. Every
 * `/ae` address on the Indian site is redirected for good to the matching one of these, or to the UAE home page where
 * there is no match.
 */
const UAE_PAGE_FOR_AE_PATH: Record<string, string> = {
  "/ae": "/",
  "/ae/microsoft-365": "/microsoft-365",
  "/ae/autodesk": "/autodesk",
  "/ae/adobe": "/adobe",
  "/ae/autocad": "/autocad",
  "/ae/adobe-creative-cloud-teams": "/adobe-creative-cloud-teams",
};

/** Where an old `/ae` address on the Indian site goes on techzoid.ae, or null for an address that is not under `/ae`. */
export function uaeAddressForAePath(pathname: string): string | null {
  const bare = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (bare !== "/ae" && !bare.startsWith("/ae/")) return null;
  const match = UAE_PAGE_FOR_AE_PATH[bare.toLowerCase()] ?? "/";
  return match === "/" ? UAE_ORIGIN : `${UAE_ORIGIN}${match}`;
}

/** The two hostnames that belong to the UAE site. */
export const UAE_APEX = "techzoid.ae";
export const UAE_WWW = "www.techzoid.ae";

/** The host with any port removed, lower-case. */
export function bareHost(host: string | null | undefined): string {
  return (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

export function regionForHost(host: string | null | undefined): Region {
  const h = bareHost(host);
  return h === UAE_APEX || h === UAE_WWW ? "AE" : "IN";
}

/** The origin a page's canonical URL, sitemap and hreflang use for this region. */
export function originForRegion(region: Region, indiaOrigin: string): string {
  return region === "AE" ? UAE_ORIGIN : indiaOrigin;
}

/**
 * Contact details printed on every UAE page, exactly as supplied by the business.
 * The Ajman address is not here: it is the branch address stored in the site settings (the one printed in
 * the footer and registered with the Ajman Free Zone), read by `getSiteConfig`.
 */
export const UAE_CONTACT = {
  phoneDisplay: "+971 58 939 7239",
  phoneE164: "+971589397239",
  /** WhatsApp is the same number. wa.me wants digits only. */
  whatsappDigits: "971589397239",
  email: "abhinav.jain@techzoid.ae",
  hours: "Mon–Sat, 9 AM–6 PM (UAE time)",
  /** schema.org opening hours: Monday to Saturday, 09:00 to 18:00. */
  openingHours: { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "18:00" },
  country: "United Arab Emirates",
  vatPercent: 5,
  currency: "AED",
  /** The lead source every enquiry made on the UAE site is tagged with in the CRM. */
  crmSource: "techzoid.ae",
} as const;

/** The countries offered on a UAE enquiry. The first is the default. */
export const UAE_ENQUIRY_COUNTRIES = ["UAE", "Saudi Arabia", "Oman", "Qatar", "Kuwait", "Bahrain", "Other"] as const;
export type UaeEnquiryCountry = (typeof UAE_ENQUIRY_COUNTRIES)[number];

/**
 * Paths that exist only for India: GST, GeM and government buying, the Delhi-area local pages,
 * the rupee price lists, and every page whose address says India. On the UAE host these answer 404
 * and are left out of the sitemap.
 */
const INDIA_ONLY_EXACT = new Set<string>([
  // Proof and reassurance pages written for Indian buyers (GST, Indian publishers' admin consoles).
  "/case-studies",
  "/genuine-licences",
  // The rupee price lists.
  "/price-list",
  "/microsoft-365-price-list",
  "/adobe-plans-and-pricing",
  "/autodesk-plans-and-pricing",
  "/microsoft-365-business-plans-and-pricing",
  "/microsoft-365-enterprise-plans-and-pricing",
  // GeM and government buying.
  "/gem-software-supplier",
  "/industries/government-psu",
  // The page for customers buying from outside India, which the UAE site replaces.
  "/global",
  // Hardware is not sold on the UAE site. These are the hardware pages and the pages of brands that sell
  // only hardware. (Each answers 404 there, is left out of the sitemap and is not linked to; the Indian site
  // is untouched.)
  "/hardware",
  "/business-laptops",
  "/enterprise-it-hardware",
  "/firewall-security",
  "/web-application-firewall",
  "/data-centre-solutions",
  ...UAE_HARDWARE_BRAND_SLUGS.map((slug) => `/brands/${slug}`),
]);

const INDIA_ONLY_PREFIXES = [
  "/hardware/",
  "/compare/",
  // The parts of the account area the UAE panel does not have (see `isUaePanelPath`).
  "/account/orders",
  "/account/licences",
  "/account/renewals",
  "/account/devices",
  "/account/company",
  "/account/reviews",
  "/account/quotes/crm",
  "/software-licensing-company-delhi",
  "/software-licensing-company-gurugram",
  "/software-licensing-company-noida",
  "/microsoft-partner-delhi",
  "/autodesk-reseller-delhi",
  "/adobe-reseller-delhi",
  "/autodesk-reseller-india",
  "/google-workspace-reseller-india",
  "/microsoft-365-partner-india",
  "/price-list/",
  "/global/",
];

/** A word in a page address that marks it as an India page: India, GST, GeM or an Indian city. */
const INDIA_WORD = /(^|-)(india|indian|gst|gem|delhi|gurugram|gurgaon|noida|ncr|mumbai|bengaluru|bangalore|hyderabad|chennai|pune|kolkata|ahmedabad|inr)(-|$)/i;

/**
 * Posts whose address does not say India but whose title does (see `isIndiaPost`). A link has only the address
 * to go on, so these are listed here; the blog route and the sitemap still decide by title.
 */
const INDIA_ONLY_POST_SLUGS = new Set<string>([
  "how-government-departments-procure-genuine-software",
  "microsoft-365-business-basic-vs-standard-vs-premium",
  "what-a-microsoft-csp-reseller-does-and-how-to-choose-one",
]);

/**
 * A post that exists only for India: its title or its address says India (or Indian), GST, GeM, or
 * how government departments buy.
 */
export function isIndiaPost(post: { slug: string; title: string }): boolean {
  return (
    INDIA_WORD.test(post.slug) ||
    /\b(india|indian|gst|gem)\b/i.test(post.title) ||
    /government departments|\bPSUs?\b/i.test(post.title)
  );
}

/**
 * A path that exists only on the Indian site. Query strings and a trailing slash are ignored.
 *
 * Posts are decided by their title as well as their address, so a path alone cannot answer for them
 * (see `isIndiaPost`); this function answers for them by address only, and the blog route applies the
 * title test as well.
 */
export function isIndiaOnlyPath(path: string): boolean {
  const p = (path.split("?")[0] ?? "").replace(/\/+$/, "") || "/";
  if (p === "/ae" || p.startsWith("/ae/")) return false;
  if (INDIA_ONLY_EXACT.has(p)) return true;
  if (INDIA_ONLY_PREFIXES.some((prefix) => p === prefix.replace(/\/$/, "") || p.startsWith(prefix))) return true;
  if (p.startsWith("/blog/")) {
    const slug = p.slice("/blog/".length);
    return INDIA_WORD.test(slug) || INDIA_ONLY_POST_SLUGS.has(slug);
  }
  // A top-level page whose address says India or GST.
  const top = p.slice(1);
  if (top && !top.includes("/") && INDIA_WORD.test(top)) return true;
  return false;
}

/**
 * Pages that belong to the Indian site's customer and staff tools. On the UAE host they are sent to the
 * Indian site, where the sign-in, the staff panel and the order pages live; cookies are per host, so
 * a session on one site is never a session on the other.
 */
const INDIA_TOOL_PREFIXES = [
  "/admin",
  "/crm",
  "/partner",
  "/account",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/track-order",
  "/buy",
  "/documents",
  "/lab",
];

/**
 * The customer panel the UAE site has of its own: sign-in and sign-up, password reset, email confirmation and
 * a small account area (overview, profile, enquiries, quotations, support). Orders, licences, renewals,
 * devices, the company area and reviews stay on the Indian site, which is where payment and GST invoicing are.
 */
const UAE_PANEL_EXACT = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/account"];
const UAE_PANEL_PREFIXES = ["/verify-email/", "/account/profile", "/account/enquiries", "/account/quotes", "/account/support"];

export function isUaePanelPath(path: string): boolean {
  const p = (path.split("?")[0] ?? "").replace(/\/+$/, "") || "/";
  if (p.startsWith("/account/quotes/crm")) return false;
  return UAE_PANEL_EXACT.includes(p) || UAE_PANEL_PREFIXES.some((prefix) => p === prefix || p.startsWith(`${prefix}/`) || p.startsWith(prefix));
}

export function isIndiaToolPath(path: string): boolean {
  return INDIA_TOOL_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

/**
 * Pages every UAE page may link to although they are not in the sitemap: the enquiry and requirement forms,
 * search, the sign-in page and order tracking. The forms and search are left out of every sitemap on purpose; the last two are
 * answered by the Indian site, where accounts and orders live.
 */
export const UAE_UTILITY_LINKS = ["/enquiry", "/search", "/login", "/requirement"] as const;

/**
 * Whether the UAE site may link to this address. An external link, a mail or phone link and an in-page anchor
 * always may. An internal link may only if the page exists on the UAE site: nothing under /ae (the old UAE
 * copy, which redirects), nothing that exists only for India, and none of the Indian site's tools except the
 * few above. The sitemap is built from the same rules (see `isIndiaOnlyPath`), so a link that passes here
 * is to a page the sitemap lists or to one of the utility pages.
 */
export const UAE_LINK_REWRITES: Readonly<Record<string, string>> = {
  // Both are permanent redirects in next.config.ts; the UAE site links to where they lead.
  "/microsoft-365/business-standard": "/products/microsoft-365-business-standard",
  "/microsoft-365/business-premium": "/products/microsoft-365-business-premium",
};

/** An internal link on the UAE site, pointed at the page a redirect leads to, so no page links to a redirect. */
export function uaeHref(href: string): string {
  const [path, rest = ""] = href.split(/(?=[?#])/, 2) as [string, string?];
  const target = UAE_LINK_REWRITES[path.replace(/\/+$/, "")];
  return target ? `${target}${rest}` : href;
}

/** A catalogue link that asks for hardware: `/products?category=servers`, `?kind=hardware` and the like. */
function isHardwareQuery(href: string): boolean {
  const query = href.split("#")[0]?.split("?")[1] ?? "";
  return /(?:^|&)category=(?:infrastructure-hardware|networking|servers|storage|workstations)(?:&|$)/.test(query) || /(?:^|&)kind=hardware(?:&|$)/.test(query);
}

export function uaeLinkable(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return true;
  const path = ((href.split(/[?#]/)[0] ?? "").replace(/\/+$/, "")) || "/";
  if (path === "/ae" || path.startsWith("/ae/")) return false;
  if (isIndiaOnlyPath(path)) return false;
  if (isHardwareQuery(href)) return false;
  if (isIndiaToolPath(path)) return (UAE_UTILITY_LINKS as readonly string[]).includes(path) || isUaePanelPath(path);
  return true;
}
