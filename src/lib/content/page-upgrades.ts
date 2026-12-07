/**
 * Per-page data for the "Compare with" and "Why buy from TechZoid" blocks added to the nine money
 * pages (December 2026). Keyed by the page's path. Every link is checked against the real routes by
 * tests/page-upgrades.test.ts, so a renamed product cannot leave a dead link behind.
 */

export type CompareLink = { href: string; label: string; note: string };

export const COMPARE_WITH: Record<string, { guides: CompareLink[]; products: CompareLink[] }> = {
  "/blog/what-is-microsoft-365-plans-apps-price-india": {
    guides: [
      { href: "/blog/microsoft-365-business-basic-vs-standard-vs-premium", label: "Microsoft 365 Business Basic vs Standard vs Premium", note: "The three business plans side by side." },
      { href: "/blog/microsoft-365-versus-google-workspace-for-indian-smes", label: "Microsoft 365 or Google Workspace", note: "How the two suites compare for an Indian SME." },
      { href: "/blog/teams-vs-google-meet-vs-zoom-for-business", label: "Teams vs Google Meet vs Zoom", note: "What each includes for meetings." },
    ],
    products: [
      { href: "/products/microsoft-365-business-basic", label: "Microsoft 365 Business Basic", note: "Web and mobile apps, email, Teams." },
      { href: "/products/microsoft-365-business-standard", label: "Microsoft 365 Business Standard", note: "Adds the installed desktop apps." },
      { href: "/products/microsoft-365-business-premium", label: "Microsoft 365 Business Premium", note: "Adds device management and security." },
    ],
  },
  "/products/microsoft-365-personal": {
    guides: [{ href: "/blog/microsoft-365-basic-vs-business-basic-vs-personal-vs-family", label: "Microsoft 365 Basic vs Business Basic vs Personal vs Family", note: "Which Microsoft 365 plan is for whom." }],
    products: [
      { href: "/products/microsoft-365-family", label: "Microsoft 365 Family", note: "For a household instead of one person." },
      { href: "/products/microsoft-365-business-basic", label: "Microsoft 365 Business Basic", note: "For a company, with admin controls." },
      { href: "/products/microsoft-office-home-2024", label: "Office Home 2024", note: "A one-time Office purchase." },
    ],
  },
  "/business-email": {
    guides: [
      { href: "/blog/microsoft-365-versus-google-workspace-for-indian-smes", label: "Microsoft 365 or Google Workspace", note: "Two suites compared for mail, files and meetings." },
      { href: "/blog/secure-business-email-providers-india", label: "Most secure business email providers in India", note: "Security checks across Microsoft, Google and Zoho." },
      { href: "/blog/what-is-business-email-hosting-india", label: "What business email hosting is", note: "What the monthly cost buys." },
    ],
    products: [
      { href: "/products/microsoft-365-business-basic", label: "Microsoft 365 Business Basic", note: "Exchange email with Teams." },
      { href: "/products/google-workspace-business-standard", label: "Google Workspace Business Standard", note: "Gmail on your domain, quote on request." },
      { href: "/products/zoho-mail", label: "Zoho Mail", note: "Email on your own domain, priced per user." },
    ],
  },
  "/products/adobe-creative-cloud-all-apps-teams": {
    guides: [
      { href: "/blog/adobe-premiere-pro-price-in-india", label: "Adobe Premiere Pro price in India", note: "When a single app beats All Apps." },
      { href: "/blog/adobe-creative-cloud-subscription-plans-for-business-india", label: "Adobe Creative Cloud plans for business", note: "Every business plan explained." },
    ],
    products: [
      { href: "/products/adobe-creative-cloud-single-app-teams", label: "Creative Cloud Single App for Teams", note: "One application per person." },
      { href: "/products/adobe-premiere-pro-teams", label: "Premiere Pro for Teams", note: "For people who only edit video." },
      { href: "/products/adobe-creative-cloud-enterprise", label: "Creative Cloud for Enterprise", note: "For larger organisations." },
    ],
  },
  "/products/microsoft-365-business-basic": {
    guides: [
      { href: "/blog/microsoft-365-business-basic-vs-standard-vs-premium", label: "Microsoft 365 Business Basic vs Standard vs Premium", note: "What each step up adds." },
      { href: "/blog/teams-vs-google-meet-vs-zoom-for-business", label: "Teams vs Google Meet vs Zoom", note: "Meeting limits and recording by plan." },
    ],
    products: [
      { href: "/products/microsoft-365-business-standard", label: "Microsoft 365 Business Standard", note: "Adds the installed desktop apps." },
      { href: "/products/microsoft-365-business-premium", label: "Microsoft 365 Business Premium", note: "Adds device management and security." },
      { href: "/products/google-workspace-business-starter", label: "Google Workspace Business Starter", note: "The Google equivalent, quote on request." },
    ],
  },
  "/products/adobe-acrobat-pro-teams": {
    guides: [{ href: "/blog/adobe-creative-cloud-subscription-plans-for-business-india", label: "Adobe Creative Cloud plans for business", note: "How Adobe's business plans fit together." }],
    products: [
      { href: "/products/adobe-acrobat-standard-teams", label: "Acrobat Standard for Teams", note: "The lighter PDF plan." },
      { href: "/products/adobe-creative-cloud-all-apps-teams", label: "Creative Cloud All Apps for Teams", note: "Acrobat Pro plus the creative apps." },
      { href: "/products/adobe-acrobat-studio", label: "Acrobat Studio", note: "Acrobat with additional tools." },
    ],
  },
  "/cad-software": {
    guides: [
      { href: "/blog/best-architecture-software-india", label: "Best architecture software in India", note: "Which toolset for which kind of practice." },
      { href: "/blog/autocad-vs-autocad-lt", label: "AutoCAD vs AutoCAD LT", note: "When 2D is enough." },
      { href: "/blog/revit-vs-autocad", label: "Revit vs AutoCAD", note: "Drafting versus BIM." },
    ],
    products: [
      { href: "/products/autocad", label: "AutoCAD", note: "2D and 3D CAD with industry toolsets." },
      { href: "/products/autocad-lt", label: "AutoCAD LT", note: "2D drafting and documentation." },
      { href: "/products/revit", label: "Revit", note: "BIM for architecture, structure and MEP." },
    ],
  },
  "/products/windows-11-pro-upgrade": {
    guides: [
      { href: "/blog/best-hp-business-laptops-india", label: "Best HP business laptops in India", note: "Notebooks we list, and the Windows licensing to plan for." },
      { href: "/blog/windows-11-pro-versus-enterprise-for-business", label: "Windows 11 Pro vs Enterprise", note: "Which edition a business needs." },
      { href: "/blog/windows-10-end-of-support-upgrade-to-windows-11-pro-india", label: "Moving from Windows 10 to Windows 11 Pro", note: "Timing and options." },
    ],
    products: [
      { href: "/products/microsoft-365-business-standard", label: "Microsoft 365 Business Standard", note: "Office apps and email for the same PCs." },
      { href: "/products/microsoft-office-home-and-business-2024", label: "Office Home & Business 2024", note: "A one-time Office purchase." },
    ],
  },
  "/products/adobe-illustrator-teams": {
    guides: [{ href: "/blog/adobe-creative-cloud-subscription-plans-for-business-india", label: "Adobe Creative Cloud plans for business", note: "Single app or All Apps." }],
    products: [
      { href: "/products/adobe-creative-cloud-all-apps-teams", label: "Creative Cloud All Apps for Teams", note: "Illustrator plus the other creative apps." },
      { href: "/products/adobe-photoshop-teams", label: "Photoshop for Teams", note: "Image editing for the same team." },
      { href: "/products/adobe-indesign-teams", label: "InDesign for Teams", note: "Page layout and print." },
    ],
  },
};

/** The publisher line that goes first in each page's "Why buy from TechZoid" list. */
export const PUBLISHER_LINES: Record<string, string[]> = {
  "/blog/what-is-microsoft-365-plans-apps-price-india": ["Microsoft Solutions Partner (Cloud Solution Provider)"],
  "/business-email": ["Microsoft Solutions Partner (Cloud Solution Provider)", "Google Workspace partner"],
  "/cad-software": ["Autodesk Reseller"],
};
