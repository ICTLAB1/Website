/**
 * Search-result titles and descriptions for the product pages that target searches where a competitor ranks
 * only around eighth to fifteenth (Prompt 26, part B). Written for this site; prices are not repeated here, so
 * the figure on the page stays the catalogue's.
 *
 * The description carries the publisher credential the site already states for the brand (`credentialFor`):
 * "Microsoft Solutions Partner", "Autodesk reseller". It is not the words "authorised reseller", which several
 * publishers tie to a signed agreement and which the site does not claim for any brand.
 */

export type EasySearchMeta = {
  /** Omit to use the catalogue-priced title built from `PRICE_TITLE_PHRASES`. */
  title?: string;
  /** The description, given the brand's stated credential (or null where the site states none). Omit to keep the catalogue snippet, which already carries the price, credential and "GST invoice". */
  description?: (credential: string | null) => string;
  /** The page heading, where the stored one does not carry the search phrase. */
  h1?: string;
};

const withCredential = (text: string, credential: string | null) => (credential ? `${text} ${credential}.` : text);

export const EASY_SEARCH_META: Record<string, EasySearchMeta> = {
  // Prompt 27, E3: product pages that own a search phrase. The stored price still appears on the page.
  "adobe-creative-cloud-all-apps-teams": {
    title: "Creative Cloud All Apps Subscription | TechZoid",
  },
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
  "microsoft-365-business-basic": {
    title: "Microsoft 365 Business Basic Price India | TechZoid",
    description: (credential) =>
      withCredential(
        "Microsoft 365 Business Basic in India: per-user plan with business email, Teams and web Office apps. GST invoice and quote.",
        credential,
      ),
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
    title: "Windows 11 Pro Price in India – Licence | TechZoid",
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
