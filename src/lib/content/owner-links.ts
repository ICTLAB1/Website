/**
 * One page owns each "price in India" search. Every other page on the same subject opens by pointing at it.
 *
 * Keyed by the page's own path. The link text is the search phrase, word for word, so the page that should rank
 * for it is the one the phrase links to. The pages themselves keep their addresses; only what they say changes.
 */
export type OwnerLink = { href: string; phrase: string; lead: string; tail?: string };

const M365 = { href: "/blog/what-is-microsoft-365-plans-apps-price-india", phrase: "Microsoft 365 price in India" };
const AUTOCAD = { href: "/blog/autocad-subscription-price-in-india", phrase: "AutoCAD price in India" };
const ADOBE = { href: "/blog/adobe-creative-cloud-price-in-india", phrase: "Adobe Creative Cloud price in India" };

export const OWNER_LINKS: Record<string, OwnerLink> = {
  // Microsoft 365, the general search.
  "/microsoft-365-business-plans-and-pricing": { ...M365, lead: "This page compares the Business plans side by side. For what Microsoft 365 costs, see", tail: "." },
  "/microsoft-365-price-list": { ...M365, lead: "This is the list of every plan we sell. For an explanation of the plans and what they cost, see", tail: "." },
  "/microsoft-365": { ...M365, lead: "This is our Microsoft 365 licensing hub. For plans and what they cost, see", tail: "." },

  // Microsoft 365 Business plans: the product page owns the price, the guide explains the plan.
  "/blog/microsoft-365-business-standard-price-in-india": {
    href: "/products/microsoft-365-business-standard",
    phrase: "Microsoft 365 Business Standard price in India",
    lead: "This guide looks at whether Business Standard is worth it and how it can be bought. For the cost per user, see",
    tail: ".",
  },
  "/blog/microsoft-365-business-basic-price-in-india": {
    href: "/products/microsoft-365-business-basic",
    phrase: "Microsoft 365 Business Basic price in India",
    lead: "This guide explains what Business Basic includes and where it stops. For the cost per user, see",
    tail: ".",
  },
  "/blog/microsoft-365-business-premium-price-in-india": {
    href: "/products/microsoft-365-business-premium",
    phrase: "Microsoft 365 Business Premium price in India",
    lead: "This guide looks at Business Premium and the two ways to pay for it. For the cost per user, see",
    tail: ".",
  },

  // AutoCAD.
  "/autocad": { ...AUTOCAD, lead: "This page is for buying an AutoCAD licence through an Autodesk reseller. For the cost, see", tail: "." },
  "/products/autocad": { ...AUTOCAD, lead: "To ask for an AutoCAD 2026 subscription quote, use this page. For the cost, see", tail: "." },

  // Adobe Creative Cloud.
  "/adobe-plans-and-pricing": { ...ADOBE, lead: "This page compares the Adobe plans for a business. For what Creative Cloud costs, see", tail: "." },
  "/adobe-creative-cloud": { ...ADOBE, lead: "This is our Adobe Creative Cloud hub for teams. For what it costs, see", tail: "." },
  "/products/adobe-creative-cloud-all-apps-teams": { ...ADOBE, lead: "To buy Creative Cloud All Apps for Teams, use this page. For what Creative Cloud costs, see", tail: "." },
};
