/**
 * Search-result titles and descriptions for the product pages that target searches where a competitor ranks
 * only around eighth to fifteenth (Prompt 26, part B). Written for this site; prices are not repeated here, so
 * the figure on the page stays the catalogue's.
 *
 * The description carries the publisher credential the site already states for the brand (`credentialFor`):
 * "Microsoft Solutions Partner", "Autodesk reseller". It is not the words "authorised reseller", which several
 * publishers tie to a signed agreement and which the site does not claim for any brand.
 */

import { composeSnippet } from "@/lib/catalogue/price-snippet";

export type EasySearchMeta = {
  /** Omit to use the catalogue-priced title built from `PRICE_TITLE_PHRASES`. */
  title?: string;
  /** The description, given the brand's stated credential (or null where the site states none). Omit to keep the catalogue snippet, which already carries the price, credential and "GST invoice". */
  description?: (credential: string | null, price?: string) => string;
  /** The page heading, where the stored one does not carry the search phrase. */
  h1?: string;
};

const withCredential = (text: string, credential: string | null) => (credential ? `${text} ${credential}.` : text);

/**
 * A snippet that leads with the catalogue price (`price` is the "₹X /user/year + 18% GST" label), then the
 * credential and "GST invoice". The page code fits it to 155 characters with `composeSnippet`.
 */
const priced = (lead: (price: string) => string) => (credential: string | null, price = "price on request") => composeSnippet(lead(price), credential, null);

export const EASY_SEARCH_META: Record<string, EasySearchMeta> = {
  // Prompt 27, E3: product pages that own a search phrase. The stored price still appears on the page.
  "onedrive-for-business-plan-1": {
    title: "Microsoft OneDrive for Business Storage | TechZoid",
    description: (credential) =>
      withCredential(
        "Microsoft OneDrive cloud storage for business in India: Plan 1 per user, quoted with a GST invoice. Get a written quote.",
        credential,
      ),
  },
  // Prompt 27, E2: new product pages. No price is stored, so the descriptions say "quoted on request".
  minitab: {
    title: "Minitab Software Price in India – Quote | TechZoid",
    h1: "Minitab software price in India",
    description: (credential) =>
      withCredential(
        "Minitab software price in India: quoted per user on request, with desktop and web options, setup help and a GST invoice. Get a written quote today.",
        credential,
      ),
  },
  "wondershare-filmora": {
    title: "Wondershare Filmora Price in India | TechZoid",
    h1: "Wondershare Filmora price in India",
    description: (credential) =>
      withCredential(
        "Wondershare Filmora price in India: subscription or one-time licence quoted for your team, with a GST invoice and setup help. Get a written quote today.",
        credential,
      ),
  },
  "nitro-pdf-pro": {
    title: "Nitro PDF Pro Price in India – Quote | TechZoid",
    h1: "Nitro PDF Pro price in India",
    description: (credential) =>
      withCredential(
        "Nitro PDF Pro price in India: Editor and Pro+ plans quoted per user on request, with a GST invoice and setup help. Get a written quote today.",
        credential,
      ),
  },
  // Prompt 27, E1: the Zoho product pages own the price searches; the landing pages own the plain product names.
  "zoho-mail": {
    title: "Zoho Mail Price in India – Per User | TechZoid",
    h1: "Zoho Mail price in India per user",
    description: (credential) =>
      withCredential(
        "Zoho Mail price in India per user: business email on your own domain, GST invoice, setup help and migration support. Get a written quote today.",
        credential,
      ),
  },
  "zoho-workplace": { title: "Zoho Workplace Price in India – Per User | TechZoid", h1: "Zoho Workplace price in India per user" },
  // Part C: pages already at positions 11-18. Their descriptions come from the catalogue snippet.
  "visio-plan-1": {
    title: "Microsoft Visio Plan 1 Price & Features India | TechZoid",
    h1: "Microsoft Visio Plan 1 price in India",
  },
  "microsoft-office-home-2024": {
    title: "Office Home 2024 Price in India – Microsoft | TechZoid",
    h1: "Office Home 2024 price in India: Microsoft Office licence",
  },
  "microsoft-office-ltsc-professional-plus-2024": {
    h1: "Office LTSC Professional Plus 2024 price in India",
  },
  "microsoft-365-personal": {
    title: "Microsoft 365 Personal Subscription Plan India | TechZoid",
    description: (credential) =>
      withCredential(
        "Microsoft 365 Personal in India: one-person plan with desktop Office apps and 1 TB OneDrive. GST invoice, written quote.",
        credential,
      ),
  },
  "windows-11-pro-upgrade": {
    // Back to the 10 December wording (see docs/seo/title-freeze.md).
    title: "Windows 11 Pro Licence Price in India | TechZoid",
    description: (credential) =>
      withCredential(
        "Windows 11 Pro licence price in India per device: Upgrade or Full licence, with a GST invoice and activation help.",
        credential,
      ),
  },
  revit: {
    title: "Revit Software – Autodesk Revit Price India | TechZoid",
    description: (credential) =>
      withCredential(
        "Revit software and Autodesk Revit subscription in India per named user, with a GST invoice, written quote and renewals handled.",
        credential,
      ),
  },
  autocad: {
    title: "AutoCAD Software – Subscription for India | TechZoid",
    description: (credential) =>
      withCredential(
        "AutoCAD software subscription for India: 2D drafting and 3D design per named user, with a GST invoice, written quotation and renewals.",
        credential,
      ),
  },
  "autocad-lt": {
    title: "AutoCAD LT Price in India – 2D CAD Software | TechZoid",
    description: (credential) =>
      withCredential(
        "AutoCAD LT price in India for 2D CAD software: yearly subscription per named user, with a GST invoice and written quotation.",
        credential,
      ),
  },
};

/** Buyer questions kept on the page, for the pages that show at most six questions in all. */
export const EASY_SEARCH_BUYER_TOPICS: Record<string, Array<"transfer" | "gst" | "delivery" | "renewal" | "cancellation" | "devices">> = {
  "microsoft-365-business-basic": ["gst", "renewal", "transfer", "delivery"],
  "microsoft-365-personal": ["gst", "renewal", "delivery"],
  "windows-11-pro-upgrade": ["gst", "transfer", "delivery", "renewal"],
};

/**
 * Prompt 28, F1: the Microsoft 365 Business pages. Unlike the pages above, each description leads with the catalogue
 * price (passed in as `price`), so the figure on the page and the one in the search result are the same.
 */
export const M365_BUSINESS_META: Record<string, EasySearchMeta> = {
  "microsoft-365-business-basic": {
    title: "Microsoft 365 Business Basic Price India | TechZoid",
    h1: "Microsoft 365 Business Basic price in India",
    description: priced((price) => `M365 Business Basic price in India: ${price}. Email, Teams, web Office apps.`),
  },
  "microsoft-365-business-premium": {
    title: "Microsoft 365 Business Premium Price & Features | TechZoid",
    h1: "Microsoft 365 Business Premium price in India and features",
    description: priced((price) => `M365 Business Premium price in India: ${price}. Intune, Entra ID P1, Defender.`),
  },
  "microsoft-365-apps-for-business": {
    title: "Microsoft 365 Apps for Business Price India | TechZoid",
    h1: "Microsoft 365 Apps for business price in India",
    description: priced((price) => `M365 Apps for business price in India: ${price}. Desktop Office apps.`),
  },
  "microsoft-office-home-and-business-2024": {
    title: "Office Home & Business 2024 Price India | TechZoid",
    h1: "Microsoft Office Home & Business 2024 price in India",
    description: priced((price) => `MS Office 2024 Home and Business price in India: ${price}. One-time purchase.`),
  },
  "microsoft-defender-for-business": {
    title: "Microsoft Defender for Business Price India | TechZoid",
    description: priced((price) => `M365 Defender for Business price in India: ${price}. Endpoint security.`),
  },
  "microsoft-365-business-standard-with-copilot": {
    title: "Microsoft 365 Business Standard Copilot Price | TechZoid",
    description: priced((price) => `Microsoft 365 Copilot for business with Standard: ${price}.`),
  },
  "microsoft-365-business-premium-with-copilot": {
    title: "Microsoft 365 Business Premium Copilot Price | TechZoid",
    description: priced((price) => `Microsoft 365 Copilot for business with Premium: ${price}.`),
  },
};

/**
 * Prompt 29, G1: the Creative Cloud page owns the Adobe Creative Cloud buying searches. The snippet leads with the
 * catalogue price, so the figure on the page and the one in the search result are the same.
 */
export const ADOBE_CC_META: Record<string, EasySearchMeta> = {
  "adobe-creative-cloud-all-apps-teams": {
    title: "Adobe Creative Cloud Pro Price in India | TechZoid",
    h1: "Adobe Creative Cloud Pro for teams (formerly All Apps): price in India",
    description: priced((price) => `Adobe Creative Cloud Pro price in India: ${price}. Formerly All Apps for teams.`),
  },
};

/** Every page whose search result is written here, whether or not the snippet carries a price. */
export const SEARCH_META: Record<string, EasySearchMeta> = { ...EASY_SEARCH_META, ...M365_BUSINESS_META, ...ADOBE_CC_META };
