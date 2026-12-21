/**
 * Search-result titles for pages whose own title is too long to keep "| TechZoid" within sixty characters.
 *
 * Each value is the title core, at most 48 characters, so that with " | TechZoid" it is at most 59. The page's own
 * heading and wording are not touched; only the title in the search result is shorter, and it keeps the page's keyword.
 * Keyed by path. `buildMetadata` reads this before fitting the title.
 */
export const SHORT_TITLES: Record<string, string> = {
  "/adobe-licensing": "Adobe Licensing for Teams and Enterprises",
  "/autodesk-plans-and-pricing": "Autodesk Plans and Pricing in India",
  "/corporate-it-solutions": "Corporate IT Solutions: Cloud and Security",
  "/faq": "FAQ: Buying Software Licences and IT Services",
  "/data-loss-prevention": "Data Loss Prevention (DLP) in India",
  "/hardware": "Business Laptops & Desktops",
  "/pdf-software": "PDF Software in India: Acrobat Pro & Standard",
  "/web-application-firewall": "Web Application Firewall (WAF) in India",
  "/products/windows-server-rds-cal-user": "Windows Server 2025 RDS User CAL",
  "/products/windows-server-rds-cal-device": "Windows Server 2025 RDS Device CAL",
  "/blog/csp-vs-enterprise-agreement-which-microsoft-licensing-model": "CSP or Enterprise Agreement for Microsoft",
  "/blog/microsoft-365-licensing-guide-for-indian-businesses": "Microsoft 365 Licensing Guide for India",
  "/blog/gst-input-credit-on-software-purchases": "GST Input Credit on Software Purchases",
  "/blog/perpetual-versus-subscription-software-licensing": "Perpetual or Subscription Software Licences",
  "/blog/windows-11-pro-upgrade-licence-price-in-india": "Windows Licence Cost in India (Windows 11 Pro)",
  "/blog/microsoft-365-business-standard-vs-business-premium": "M365 Business Standard vs Business Premium",
  "/blog/microsoft-office-ltsc-2024-vs-microsoft-365": "Office 2024 vs Microsoft 365 for Business",
  "/blog/autodesk-aec-collection-explained": "Autodesk AEC Collection: What's Included",
  "/blog/common-software-licensing-mistakes": "Ten Software Licensing Mistakes",
  "/blog/adobe-creative-cloud-price-in-india": "Adobe Creative Cloud Price in India",
  "/blog/how-government-departments-procure-genuine-software": "How Government Departments Buy Genuine Software",
  "/blog/preparing-for-a-software-licence-audit": "Preparing for a Software Licence Audit",
  "/blog/teams-vs-google-meet-vs-zoom-for-business": "Video Conferencing: Teams vs Meet vs Zoom",
  "/blog/revit-vs-autocad": "Revit vs AutoCAD: Differences and Price",
  "/blog/how-to-choose-a-microsoft-365-partner-in-india": "How to Choose a Microsoft 365 Partner",
  "/blog/microsoft-365-business-basic-vs-standard-vs-premium": "M365 Business Basic vs Standard vs Premium",
  "/blog/how-to-choose-an-autodesk-reseller-in-india": "How to Choose an Autodesk Reseller",
  "/blog/best-architecture-software-india": "Best Architecture Software in India",
  "/blog/top-10-cloud-computing-services-india": "Top 10 Cloud Computing Services in India",
  "/blog/maya-vs-3ds-max-which-autodesk-tool-to-buy": "Autodesk Maya vs 3ds Max: Which to Buy",
  "/blog/microsoft-365-basic-vs-business-basic-vs-personal-vs-family": "M365 Basic, Business Basic, Personal, Family",
  "/blog/microsoft-365-business-standard-price-in-india": "Microsoft 365 Business Standard: How to Buy",
  "/blog/adobe-creative-cloud-subscription-plans-for-business-india": "Adobe Creative Cloud Plans for Business",
  "/blog/how-to-choose-a-google-workspace-reseller-in-india": "How to Choose a Google Workspace Reseller",
  "/blog/microsoft-365-business-premium-price-in-india": "Microsoft 365 Business Premium: How to Buy",
  "/blog/microsoft-365-business-basic-price-in-india": "Microsoft 365 Business Basic: What You Get",
};
