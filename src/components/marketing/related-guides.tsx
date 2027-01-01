import { uaeLinkable } from "@/lib/region";
import { regionForRender } from "@/lib/region-server";
import Link from "next/link";

import { prisma } from "@/lib/db";
import { tags } from "@/lib/cache";
import { cached } from "@/lib/queries/cached";

/**
 * "Related guides" on the pages people land on to buy.
 *
 * The articles that answer the questions around a purchase (what it costs, how
 * it is licensed, how to buy it properly) were reachable from the blog index and
 * from each other, and from few of the pages a buyer actually reads. A guide with
 * no links from a product or hub page is a guide search engines find but treat as
 * unimportant. This puts an explicit, hand-chosen list on each of those pages.
 *
 * Chosen by hand, not by keyword match, because a regular expression on the
 * address links "microsoft" to every Microsoft article whether or not it helps
 * the reader. Only published articles are shown; a slug that is not (yet)
 * published simply does not appear.
 */
const GUIDES: Record<string, string[]> = {
  "/autocad": [
    "autocad-subscription-price-in-india",
    "autocad-subscription-versus-the-alternatives",
    "autocad-vs-autocad-lt",
    "autodesk-flex-versus-named-user-subscriptions",
    "preparing-for-a-software-licence-audit",
    "how-government-departments-procure-genuine-software",
  ],
  "/revit": [
    "revit-vs-autocad",
    "autodesk-aec-collection-explained",
    "autodesk-flex-versus-named-user-subscriptions",
    "best-cad-software-india",
    "preparing-for-a-software-licence-audit",
  ],
  "/microsoft-365": [
    "microsoft-365-business-basic-vs-standard-vs-premium",
    "microsoft-365-business-standard-vs-business-premium",
    "microsoft-365-licensing-guide-for-indian-businesses",
    "microsoft-office-ltsc-2024-vs-microsoft-365",
    "how-to-buy-genuine-microsoft-licences-in-india",
    "preparing-for-a-software-licence-audit",
  ],
  "/microsoft-office-ltsc": [
    "microsoft-office-ltsc-2024-vs-microsoft-365",
    "how-to-buy-genuine-microsoft-licences-in-india",
    "preparing-for-a-software-licence-audit",
    "how-government-departments-procure-genuine-software",
    "windows-server-2025-licensing-explained",
  ],
  "/price-list": [
    "how-to-buy-genuine-microsoft-licences-in-india",
    "how-government-departments-procure-genuine-software",
    "microsoft-office-ltsc-2024-vs-microsoft-365",
    "windows-server-2025-licensing-explained",
    "preparing-for-a-software-licence-audit",
    "adobe-creative-cloud-price-in-india",
    "common-software-licensing-mistakes",
  ],
};

Object.assign(GUIDES, {
  "/cad-software": ["best-cad-software-india", "autocad-subscription-price-in-india", "autocad-vs-autocad-lt", "autodesk-flex-versus-named-user-subscriptions"],
  "/bim-software": ["best-cad-software-india", "revit-vs-autocad", "autodesk-aec-collection-explained"],
  "/microsoft-licensing": ["what-is-a-digital-licence", "how-to-buy-genuine-microsoft-licences-in-india", "common-software-licensing-mistakes", "preparing-for-a-software-licence-audit", "windows-server-2025-licensing-explained"],
  "/enterprise": ["how-government-departments-procure-genuine-software", "how-to-buy-genuine-microsoft-licences-in-india", "preparing-for-a-software-licence-audit", "what-is-a-digital-licence", "common-software-licensing-mistakes"],
  "/windows-server": ["windows-server-2025-licensing-explained", "windows-server-2025-core-licence-price-in-india", "preparing-for-a-software-licence-audit", "how-government-departments-procure-genuine-software"],
  "/microsoft-365-business-plans-and-pricing": ["microsoft-365-business-basic-price-in-india", "microsoft-365-business-standard-price-in-india", "microsoft-365-business-premium-price-in-india", "microsoft-365-business-basic-vs-standard-vs-premium"],
  "/services/cloud": ["top-10-cloud-computing-services-india", "planning-a-cloud-migration-that-does-not-cost-more"],
  "/services/azure": ["top-10-cloud-computing-services-india", "planning-a-cloud-migration-that-does-not-cost-more"],
  "/services/aws": ["top-10-cloud-computing-services-india", "planning-a-cloud-migration-that-does-not-cost-more"],
  "/services/email-migration": ["secure-business-email-providers-india", "microsoft-365-versus-google-workspace-for-indian-smes"],
  "/products/microsoft-365-business-basic": ["microsoft-365-business-basic-price-in-india", "microsoft-365-business-basic-vs-standard-vs-premium"],
  // The pages that lost search clicks in December 2026 (see docs/seo/title-freeze.md): the guides that answer the same questions.
  "/products/microsoft-office-ltsc-standard-2024": ["microsoft-office-ltsc-2024-vs-microsoft-365", "how-to-buy-genuine-microsoft-licences-in-india"],
  "/products/microsoft-office-ltsc-professional-plus-2024": ["microsoft-office-ltsc-2024-vs-microsoft-365", "how-to-buy-genuine-microsoft-licences-in-india"],
  "/products/windows-11-pro-upgrade": ["windows-11-pro-upgrade-licence-price-in-india", "windows-11-pro-versus-enterprise-for-business", "windows-10-end-of-support-upgrade-to-windows-11-pro-india"],
  "/products/microsoft-365-business-standard": ["microsoft-365-business-standard-price-in-india", "microsoft-365-business-basic-vs-standard-vs-premium", "microsoft-office-ltsc-2024-vs-microsoft-365"],
  "/products/microsoft-365-business-premium": ["microsoft-365-business-premium-price-in-india", "microsoft-365-business-standard-vs-business-premium"],
  "/products/microsoft-365-copilot": ["microsoft-365-copilot-licensing-in-india"],
  "/products/microsoft-365-business-standard-with-copilot": ["microsoft-365-copilot-licensing-in-india"],
  "/products/microsoft-365-business-premium-with-copilot": ["microsoft-365-copilot-licensing-in-india"],
  "/products/windows-server-2025-standard": ["windows-server-2025-core-licence-price-in-india", "windows-server-2025-licensing-explained"],
  "/products/windows-server-2025-datacenter": ["windows-server-2025-core-licence-price-in-india", "windows-server-2025-licensing-explained"],
});
GUIDES["/autocad"]!.push("best-cad-software-india");
GUIDES["/microsoft-365"]!.push("microsoft-365-business-standard-price-in-india", "what-is-microsoft-365-plans-apps-price-india");
GUIDES["/price-list"]!.push("what-is-a-digital-licence");

/*
 * Inbound links for the guides Search Console lists as "crawled, currently not indexed".
 *
 * A guide that three pages point at reads as unimportant. Each topic below names the
 * guides and the product and hub pages a reader of those guides would also be on; every
 * listed page gets every listed guide, so each guide ends up linked from five or more
 * relevant pages besides the blog index and the footer. Slugs that are not published (or
 * pages that do not exist) are skipped, so a mistake here shows nothing rather than a 404.
 */
const TOPICS: Array<{ guides: string[]; pages: string[] }> = [
  {
    guides: ["microsoft-365-business-basic-price-in-india", "microsoft-365-business-standard-price-in-india", "microsoft-365-business-premium-price-in-india"],
    pages: ["/microsoft", "/microsoft-365", "/services/microsoft-365", "/microsoft-partner-delhi", "/products/microsoft-365-business-basic", "/products/microsoft-365-business-standard", "/products/microsoft-365-business-premium"],
  },
  {
    guides: ["microsoft-365-e3-vs-e5-for-indian-businesses", "microsoft-365-business-premium-security-you-already-own"],
    pages: ["/microsoft-365-enterprise-plans-and-pricing", "/microsoft", "/services/microsoft-365", "/services/cybersecurity", "/products/microsoft-365-e3", "/products/microsoft-365-e5", "/products/microsoft-365-business-premium", "/solutions/security-compliance"],
  },
  {
    guides: ["microsoft-365-basic-vs-business-basic-vs-personal-vs-family", "what-is-microsoft-365-plans-apps-price-india"],
    pages: ["/microsoft", "/microsoft-365", "/microsoft-office", "/products/microsoft-365-personal", "/products/microsoft-365-family", "/products/microsoft-365-business-basic", "/microsoft-365-business-plans-and-pricing"],
  },
  {
    guides: ["windows-10-end-of-support-upgrade-to-windows-11-pro-india", "windows-11-pro-upgrade-licence-price-in-india", "windows-11-pro-versus-enterprise-for-business"],
    pages: ["/microsoft", "/microsoft-licensing", "/products/windows-11-pro-upgrade", "/products/windows-11-enterprise-e3", "/services/endpoint-management", "/services/licence-management", "/business-laptops", "/enterprise-it-hardware"],
  },
  {
    guides: ["perpetual-versus-subscription-software-licensing", "what-to-check-before-a-software-renewal", "common-software-licensing-mistakes", "what-is-a-digital-licence"],
    pages: ["/microsoft-licensing", "/adobe-licensing", "/autodesk-licensing", "/services/licence-management", "/services/software-asset-management", "/microsoft-office", "/microsoft-office-ltsc", "/adobe", "/autodesk", "/enterprise"],
  },
  {
    guides: ["windows-server-2025-core-licence-price-in-india", "windows-server-2025-licensing-explained"],
    pages: ["/windows-server", "/sql-server", "/microsoft-licensing", "/data-centre-solutions", "/enterprise-it-hardware", "/services/azure", "/products/windows-server-2025-standard", "/products/windows-server-2025-datacenter"],
  },
  {
    guides: ["what-a-microsoft-csp-reseller-does-and-how-to-choose-one", "csp-vs-enterprise-agreement-which-microsoft-licensing-model"],
    pages: ["/microsoft-csp", "/microsoft", "/microsoft-partner-delhi", "/microsoft-licensing", "/services/it-procurement", "/services/licence-management", "/enterprise"],
  },
  {
    guides: ["zoho-mail-price-plans-and-setup-india", "zoho-pricing-in-india-how-it-works"],
    pages: ["/zoho", "/zoho-mail", "/zoho-workplace", "/zoho-books", "/zoho-crm", "/zoho-crm-price-in-india", "/business-email", "/services/email-migration", "/products/zoho-mail", "/products/zoho-workplace"],
  },
  {
    guides: ["what-is-business-email-hosting-india", "secure-business-email-providers-india"],
    pages: ["/business-email", "/email-security", "/zoho-mail", "/google-workspace", "/services/email-migration", "/microsoft-365", "/services/cybersecurity"],
  },
  {
    guides: ["microsoft-365-versus-google-workspace-for-indian-smes", "teams-vs-google-meet-vs-zoom-for-business"],
    pages: ["/google-workspace", "/google-workspace-price-in-india", "/microsoft-365", "/business-email", "/services/microsoft-365", "/solutions/modern-workplace", "/brands/google-workspace"],
  },
  {
    guides: ["best-video-editing-software-for-business-india"],
    pages: ["/video-editing-software", "/adobe-premiere-pro", "/adobe-after-effects", "/adobe-creative-cloud", "/adobe", "/maya", "/solutions/design-engineering", "/industries/media-creative", "/products/adobe-premiere-pro-teams"],
  },
  {
    guides: ["adobe-premiere-pro-price-in-india", "adobe-creative-cloud-price-in-india", "adobe-creative-cloud-subscription-plans-for-business-india"],
    pages: ["/adobe", "/adobe-creative-cloud", "/adobe-plans-and-pricing", "/adobe-licensing", "/video-editing-software", "/products/adobe-creative-cloud-all-apps-teams", "/products/adobe-premiere-pro-teams"],
  },
  {
    guides: ["maya-vs-3ds-max-which-autodesk-tool-to-buy"],
    pages: ["/maya", "/autodesk", "/autodesk-licensing", "/autodesk-plans-and-pricing", "/solutions/design-engineering", "/industries/media-creative", "/products/autodesk-maya", "/products/autodesk-3ds-max"],
  },
  {
    guides: ["what-is-cad-software-types-and-uses-india", "best-cad-software-india"],
    pages: ["/cad-software", "/autocad", "/autodesk", "/bim-software", "/architecture-software", "/fusion-360", "/solutions/design-engineering", "/products/autodesk-fusion"],
  },
  {
    guides: ["best-architecture-software-india", "revit-vs-autocad"],
    pages: ["/architecture-software", "/bim-software", "/revit", "/autodesk", "/solutions/architecture-construction", "/industries/aec", "/products/autodesk-revit"],
  },
  {
    guides: ["business-laptop-buying-guide-india", "best-hp-business-laptops-india"],
    pages: ["/business-laptops", "/hardware", "/enterprise-it-hardware", "/brands/hp", "/brands/lenovo", "/brands/acer", "/products/hp-255-g10"],
  },
  {
    guides: ["top-10-cloud-computing-services-india", "planning-a-cloud-migration-that-does-not-cost-more"],
    pages: ["/services/cloud", "/services/azure", "/services/aws", "/services/google-cloud", "/solutions/cloud-transformation", "/solutions/technology", "/data-centre-solutions", "/services/backup-disaster-recovery"],
  },
  {
    guides: ["top-firewall-brands-india-fortinet-sophos-sonicwall-cisco", "how-to-choose-business-firewall-hardware-india"],
    pages: ["/firewall-security", "/web-application-firewall", "/zero-trust-network-access", "/services/managed-firewall-services", "/services/cybersecurity", "/solutions/security-compliance", "/brands/fortinet", "/brands/sophos", "/brands/sonicwall", "/brands/cisco"],
  },
];
for (const { guides, pages } of TOPICS) {
  for (const page of pages) {
    const list = (GUIDES[page] ??= []);
    for (const guide of guides) if (!list.includes(guide)) list.push(guide);
  }
}

/**
 * "Read next" under an article: the guides that answer the question after this
 * one. Chosen by hand for the posts that otherwise end a reader's path.
 */
export const BLOG_SEE_ALSO: Record<string, string[]> = {
  "autocad-lifetime-licence-or-older-version": ["autocad-subscription-price-in-india", "autocad-vs-autocad-lt"],
  "autocad-subscription-versus-the-alternatives": ["autocad-subscription-price-in-india", "autocad-vs-autocad-lt"],
  "windows-11-pro-versus-enterprise-for-business": ["windows-11-pro-upgrade-licence-price-in-india"],
  "windows-10-end-of-support-upgrade-to-windows-11-pro-india": ["windows-11-pro-upgrade-licence-price-in-india"],
  "best-cad-software-india": ["autocad-vs-autocad-lt", "revit-vs-autocad"],
  "autocad-vs-autocad-lt": ["best-cad-software-india", "autocad-subscription-price-in-india"],
  "revit-vs-autocad": ["best-cad-software-india", "autodesk-aec-collection-explained"],
  "how-to-buy-genuine-microsoft-licences-in-india": ["what-is-a-digital-licence", "preparing-for-a-software-licence-audit"],
  "microsoft-365-business-basic-vs-standard-vs-premium": ["what-is-microsoft-365-plans-apps-price-india", "microsoft-365-business-standard-vs-business-premium"],
  "microsoft-365-licensing-guide-for-indian-businesses": ["what-is-microsoft-365-plans-apps-price-india", "microsoft-365-copilot-licensing-in-india"],
  "common-software-licensing-mistakes": ["preparing-for-a-software-licence-audit", "how-to-buy-genuine-microsoft-licences-in-india", "what-is-a-digital-licence"],
  "microsoft-365-business-basic-price-in-india": ["microsoft-365-business-standard-price-in-india", "microsoft-365-business-basic-vs-standard-vs-premium"],
  "microsoft-365-business-standard-price-in-india": ["microsoft-365-business-premium-price-in-india", "microsoft-365-business-basic-vs-standard-vs-premium"],
  "microsoft-365-business-premium-price-in-india": ["microsoft-365-business-standard-vs-business-premium", "microsoft-365-business-standard-price-in-india"],
  "microsoft-365-business-standard-vs-business-premium": ["microsoft-365-business-premium-price-in-india", "microsoft-365-copilot-licensing-in-india"],
  "microsoft-365-copilot-licensing-in-india": ["microsoft-365-licensing-guide-for-indian-businesses", "microsoft-365-business-standard-vs-business-premium"],
  "microsoft-365-versus-google-workspace-for-indian-smes": ["secure-business-email-providers-india", "microsoft-365-business-basic-vs-standard-vs-premium"],
  "planning-a-cloud-migration-that-does-not-cost-more": ["top-10-cloud-computing-services-india", "common-software-licensing-mistakes"],
  "secure-business-email-providers-india": ["microsoft-365-versus-google-workspace-for-indian-smes", "microsoft-365-business-basic-vs-standard-vs-premium", "top-firewall-brands-india-fortinet-sophos-sonicwall-cisco"],
  "top-10-cloud-computing-services-india": ["planning-a-cloud-migration-that-does-not-cost-more", "secure-business-email-providers-india", "top-firewall-brands-india-fortinet-sophos-sonicwall-cisco"],
  "top-firewall-brands-india-fortinet-sophos-sonicwall-cisco": ["secure-business-email-providers-india", "top-10-cloud-computing-services-india"],
  "what-is-a-digital-licence": ["how-to-buy-genuine-microsoft-licences-in-india", "common-software-licensing-mistakes"],
  "what-is-microsoft-365-plans-apps-price-india": ["microsoft-365-business-basic-vs-standard-vs-premium", "microsoft-365-licensing-guide-for-indian-businesses"],
  "windows-server-2025-core-licence-price-in-india": ["windows-server-2025-licensing-explained", "preparing-for-a-software-licence-audit"],
};

const load = cached(
  async (slugs: string[]) => {
    const rows = await prisma.blogPost.findMany({
      where: { slug: { in: slugs }, status: "PUBLISHED", deletedAt: null },
      select: { slug: true, title: true },
    });
    return slugs.flatMap((slug) => rows.filter((row) => row.slug === slug));
  },
  ["related-guides-v1"],
  [tags.posts],
);

export function hasRelatedGuides(path: string): boolean {
  return path in GUIDES;
}

export async function RelatedGuides({ path, slugs: given, heading = "Related guides", inline = false }: { path?: string; slugs?: string[]; heading?: string; inline?: boolean }) {
  const slugs = given ?? (path ? GUIDES[path] : undefined);
  if (!slugs) return null;
  const uae = regionForRender() === "AE";
  const posts = (await load(slugs)).filter((post) => !uae || uaeLinkable(`/blog/${post.slug}`));
  if (posts.length === 0) return null;
  const list = (
    <>
      <h2 id="related-guides" className="text-[1.5rem] font-bold text-career-navy">
        {heading}
      </h2>
      <ul className="mt-4 grid gap-x-8 gap-y-2 md:grid-cols-2">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`} className="inline-block py-1 text-[16.5px] text-accent-700 underline underline-offset-2 hover:text-accent-800">
              {post.title}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
  // Inline: inside a page that already has its own container (a product page, an article).
  if (inline) {
    return (
      <section aria-labelledby="related-guides" className="mt-12 border-t border-line pt-8">
        {list}
      </section>
    );
  }
  return (
    <section aria-labelledby="related-guides" className="border-t border-line bg-white py-12">
      <div className="container-page">{list}</div>
    </section>
  );
}
