/**
 * Inbound links for the pages sitting at positions 11-18 on Google (Prompt 26, part C).
 *
 * Each target lists the related product pages and articles that point to it, with descriptive link text, so a page
 * that is close to page one is reachable from the pages a reader of that subject is already on. The pages are chosen
 * by hand. `tests/page-one-push.test.ts` checks every address against the real catalogue and article slugs.
 */

export type InboundTarget = { href: string; label: string; from: string[] };

export const INBOUND_TARGETS: InboundTarget[] = [
  {
    href: "/blog/autocad-subscription-price-in-india",
    label: "AutoCAD price in India: subscription plans explained",
    from: ["/products/autocad", "/products/autocad-lt", "/blog/revit-vs-autocad", "/blog/autocad-vs-autocad-lt"],
  },
  {
    href: "/products/visio-plan-1",
    label: "Microsoft Visio Plan 1 price and features in India",
    from: ["/products/visio-plan-2", "/products/microsoft-365-business-standard", "/blog/what-is-microsoft-365-plans-apps-price-india"],
  },
  {
    href: "/products/revit",
    label: "Revit software price in India",
    from: ["/products/autocad", "/products/autodesk-revit-lt", "/blog/revit-vs-autocad"],
  },
  {
    href: "/adobe-photoshop",
    label: "Adobe Photoshop price in India for teams",
    from: ["/products/adobe-photoshop-teams", "/products/adobe-illustrator-teams", "/products/adobe-creative-cloud-all-apps-teams"],
  },
  {
    href: "/blog/adobe-premiere-pro-price-in-india",
    label: "Adobe Premiere Pro subscription price in India",
    from: ["/products/adobe-premiere-pro-teams", "/products/adobe-creative-cloud-all-apps-teams", "/blog/best-video-editing-software-for-business-india"],
  },
  {
    href: "/blog/what-is-microsoft-365-plans-apps-price-india",
    label: "What Microsoft 365 is, its plans and Office 365 licence prices in India",
    from: ["/products/microsoft-365-business-standard", "/products/microsoft-365-business-premium", "/blog/microsoft-365-licensing-guide-for-indian-businesses"],
  },
  {
    href: "/products/microsoft-office-home-2024",
    label: "Office Home 2024 price in India",
    from: ["/products/microsoft-365-personal", "/products/microsoft-office-home-and-business-2024", "/blog/microsoft-office-ltsc-2024-vs-microsoft-365"],
  },
  {
    href: "/products/microsoft-office-ltsc-professional-plus-2024",
    label: "Office LTSC Professional Plus 2024 price in India",
    from: ["/products/microsoft-office-ltsc-standard-2024", "/products/microsoft-office-home-and-business-2024", "/blog/microsoft-office-ltsc-2024-vs-microsoft-365"],
  },
  // The pages that lost search clicks in December 2026 (see docs/seo/title-freeze.md).
  {
    href: "/products/microsoft-office-ltsc-standard-2024",
    label: "Office LTSC Standard 2024: what it is and how to buy it",
    from: ["/products/microsoft-office-ltsc-professional-plus-2024", "/products/microsoft-office-home-and-business-2024", "/blog/microsoft-office-ltsc-2024-vs-microsoft-365"],
  },
  {
    href: "/products/windows-11-pro-upgrade",
    label: "Windows 11 Pro licence price in India",
    from: ["/blog/windows-11-pro-upgrade-licence-price-in-india", "/blog/windows-11-pro-versus-enterprise-for-business", "/blog/windows-10-end-of-support-upgrade-to-windows-11-pro-india"],
  },
  {
    href: "/price-list",
    label: "Software price list for India",
    from: ["/products/autocad", "/products/microsoft-365-business-standard", "/blog/autocad-subscription-price-in-india"],
  },
  {
    href: "/zoho-crm",
    label: "Zoho CRM price in India: editions and setup",
    from: ["/products/zoho-mail", "/products/zoho-workplace", "/blog/zoho-pricing-in-india-how-it-works"],
  },
];

/** The links that go on one page, never to the page itself. */
export function inboundLinksFor(path: string): Array<{ href: string; label: string }> {
  return INBOUND_TARGETS.filter((target) => target.from.includes(path) && target.href !== path).map(({ href, label }) => ({ href, label }));
}
