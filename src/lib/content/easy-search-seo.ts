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
  title: string;
  /** The description, given the brand's stated credential (or null where the site states none). */
  description: (credential: string | null) => string;
};

const withCredential = (text: string, credential: string | null) => (credential ? `${text} ${credential}.` : text);

export const EASY_SEARCH_META: Record<string, EasySearchMeta> = {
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
