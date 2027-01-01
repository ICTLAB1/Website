import { NextResponse } from "next/server";

import { COMPANY_DESCRIPTION, absoluteUrl } from "@/lib/seo";
import { isUae } from "@/lib/region-server";
import { getSiteConfig } from "@/lib/site-config";

/**
 * `llms.txt` — a short, human-and-machine-readable map of the site for an AI
 * assistant or an LLM-driven search crawler, per the convention at
 * llmstxt.org. Not a replacement for `sitemap.xml`: that enumerates every
 * indexable URL for a conventional crawler, this is a hand-picked path
 * through the handful of pages that actually explain the business, for a
 * reader with no patience for the other few hundred.
 *
 * Rendered on request, for the same reason `robots.ts` and `sitemap.ts` are:
 * `appUrl()` and the business identity both come from the database and the
 * environment, and a build has neither.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getSiteConfig();

  // The UAE site's own short map: pages that exist there, no rupee or GST wording.
  if (await isUae()) {
    const uae = [
      `# ${config.tradingName}`,
      "",
      "> Enterprise software licensing, cloud and IT solutions for UAE and GCC businesses. Prices are in dirhams, excluding 5% UAE VAT.",
      "",
      "## Pages",
      ...[
        ["Home", "/"],
        ["Microsoft 365 for UAE businesses", "/microsoft-365"],
        ["Autodesk", "/autodesk"],
        ["Adobe", "/adobe"],
        ["Software catalogue", "/products"],
        ["Technology brands supplied", "/brands"],
        ["IT services", "/services"],
        ["Solutions by use case", "/solutions"],
        ["Industries served", "/industries"],
        ["About TechZoid", "/about"],
        ["Contact", "/contact"],
      ].map(([title, path]) => `- [${title}](${absoluteUrl(path!)})`),
      "",
    ];
    return new NextResponse(uae.join("\n"), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
  }

  type Link = { title: string; path: string; note?: string };
  const sections: Array<{ heading: string; links: Link[] }> = [
    {
      heading: "Company",
      links: [
        { title: "About TechZoid", path: "/about", note: "Who we are, our registrations and our ISO certificates." },
        { title: "Contact sales", path: "/contact", note: "Office address, phone and map." },
        { title: "Support centre", path: "/support" },
        { title: "Careers", path: "/careers" },
      ],
    },
    {
      heading: "Brand hubs: reseller in India",
      links: [
        { title: "Microsoft reseller in India", path: "/microsoft", note: "Microsoft 365, Office, Windows Server and SQL Server, with licensing advice before purchase." },
        { title: "Adobe reseller in India", path: "/adobe", note: "Creative Cloud, Acrobat and the single apps, licensed per named user." },
        { title: "Autodesk reseller in India", path: "/autodesk", note: "AutoCAD, Revit, the AEC Collection and more, as named-user subscriptions." },
      ],
    },
    {
      heading: "Delhi NCR",
      links: [
        { title: "Software licensing company in Delhi NCR", path: "/software-licensing-company-delhi", note: "Our New Delhi office and the areas we serve." },
        { title: "Microsoft partner in Delhi", path: "/microsoft-partner-delhi", note: "Microsoft 365, Office and Windows for Delhi businesses." },
        { title: "Autodesk reseller in Delhi", path: "/autodesk-reseller-delhi", note: "AutoCAD, Revit and Civil 3D for architects and engineers." },
        { title: "Adobe reseller in Delhi", path: "/adobe-reseller-delhi", note: "Creative Cloud and Acrobat for agencies and print teams." },
      ],
    },
    {
      heading: "Software category guides",
      links: [
        { title: "CAD software in India", path: "/cad-software", note: "AutoCAD, AutoCAD LT, Revit, Fusion and more compared, with prices." },
        { title: "BIM software in India", path: "/bim-software", note: "Revit, Revit LT, the AEC Collection and Navisworks compared." },
        { title: "Architecture software in India", path: "/architecture-software", note: "What an architecture practice needs, and which product covers it." },
        { title: "Video editing software in India", path: "/video-editing-software", note: "Premiere Pro, After Effects, Audition and Creative Cloud compared." },
        { title: "PDF software in India", path: "/pdf-software", note: "Adobe Acrobat Pro and Standard compared." },
      ],
    },
    {
      heading: "Product price pages",
      links: [
        { title: "AutoCAD 2026 subscription: get a quote", path: "/products/autocad", note: "Annual subscription per user, excluding GST." },
        { title: "AutoCAD LT price in India", path: "/products/autocad-lt", note: "The 2D drafting subscription." },
        { title: "Revit price in India", path: "/products/revit", note: "BIM modelling subscription." },
        { title: "Microsoft 365 Business Basic price", path: "/products/microsoft-365-business-basic" },
        { title: "Microsoft 365 Business Standard price", path: "/products/microsoft-365-business-standard" },
        { title: "Microsoft 365 Business Premium price", path: "/products/microsoft-365-business-premium" },
        { title: "Microsoft 365 Personal and Family", path: "/products/microsoft-365-personal", note: "Home plans." },
        { title: "Office LTSC Professional Plus 2024 price", path: "/products/microsoft-office-ltsc-professional-plus-2024", note: "One-time Office for volume customers." },
        { title: "Adobe Creative Cloud for Teams price", path: "/products/adobe-creative-cloud-all-apps-teams" },
        { title: "Adobe Acrobat Pro for Teams price", path: "/products/adobe-acrobat-pro-teams" },
        { title: "Adobe Illustrator for Teams price", path: "/products/adobe-illustrator-teams" },
        { title: "Windows 11 Pro upgrade price", path: "/products/windows-11-pro-upgrade" },
        { title: "CorelDRAW price in India", path: "/coreldraw-price-in-india", note: "Perpetual, subscription and volume licences." },
        { title: "Microsoft 365 Business Basic price in India", path: "/microsoft-365-business-basic-price-in-india" },
        { title: "Google Workspace price in India", path: "/google-workspace-price-in-india", note: "Plans compared, quoted in writing, with migration." },
        { title: "Zoho CRM price and partner in India", path: "/zoho-crm-price-in-india" },
        { title: "Full price list", path: "/price-list", note: "Every product we supply with its annual price per user, excluding GST." },
      ],
    },
    {
      heading: "Key guides",
      links: [
        { title: "What is Microsoft 365? Plans, apps and price in India", path: "/blog/what-is-microsoft-365-plans-apps-price-india" },
        { title: "Microsoft 365 Business Basic vs Standard vs Premium", path: "/blog/microsoft-365-business-basic-vs-standard-vs-premium" },
        { title: "Office LTSC 2024 vs Microsoft 365", path: "/blog/microsoft-office-ltsc-2024-vs-microsoft-365" },
        { title: "How to buy genuine Microsoft licences in India", path: "/blog/how-to-buy-genuine-microsoft-licences-in-india" },
        { title: "AutoCAD price in India: the full guide", path: "/blog/autocad-subscription-price-in-india" },
        { title: "AutoCAD vs AutoCAD LT", path: "/blog/autocad-vs-autocad-lt" },
        { title: "Revit vs AutoCAD", path: "/blog/revit-vs-autocad" },
        { title: "Adobe Creative Cloud price in India", path: "/blog/adobe-creative-cloud-price-in-india" },
      ],
    },
    {
      heading: "Catalogue",
      links: [
        { title: "Software and hardware catalogue", path: "/products" },
        { title: "Technology brands supplied", path: "/brands" },
        { title: "Enterprise IT hardware", path: "/hardware" },
      ],
    },
    {
      heading: "By industry and use case",
      links: [
        { title: "Industries served", path: "/industries" },
        { title: "Enterprise procurement", path: "/enterprise" },
        { title: "Solutions by use case", path: "/solutions" },
        { title: "IT services", path: "/services" },
      ],
    },
    {
      heading: "Resources",
      links: [
        { title: "Licensing and procurement articles", path: "/blog" },
        { title: "Resource centre", path: "/resources" },
      ],
    },
  ];

  const lines = [
    `# ${config.tradingName}`,
    "",
    `> ${COMPANY_DESCRIPTION}`,
    "",
    ...sections.flatMap((section) => [
      `## ${section.heading}`,
      ...section.links.map((link) => `- [${link.title}](${absoluteUrl(link.path)})${link.note ? `: ${link.note}` : ""}`),
      "",
    ]),
  ];

  return new NextResponse(lines.join("\n").trimEnd() + "\n", {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
