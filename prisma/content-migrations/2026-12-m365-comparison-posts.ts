import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Prompt 28, part F4: three new comparison articles, and sections added to three that already exist (so two of
 * our pages never compete for the same search). Facts come from Microsoft Learn, read on 21 December 2026:
 * "Microsoft 365 and Office 365 plan options", "Microsoft 365 services, plans, programs, licenses, and
 * subscriptions", "Office applications service description" and "Compare Microsoft Copilot in Microsoft 365
 * E3, E5, and E7".
 *
 * Idempotent: an article is created only while its address is free; a section is appended only while the
 * article does not already contain its heading; FAQs are added only while the question is not there; an
 * administrator's edit is never overwritten.
 */
const NEW_SLUGS = [
  "microsoft-365-vs-office-365-what-changed",
  "copilot-for-microsoft-365-vs-copilot-pro",
  "microsoft-new-commerce-nce-microsoft-365-renewal",
];

const CTA = "Not sure which plan? [Get a quote](/enquiry).";

type Extension = { slug: string; heading: string; text: string; faqs: Array<{ question: string; answer: string }> };

const EXTENSIONS: Extension[] = [
  {
    slug: "microsoft-365-business-basic-vs-standard-vs-premium",
    heading: "## Teams, Copilot and the Apps for business plan",
    text: `## Teams, Copilot and the Apps for business plan

**Does Business Standard include Teams?** Yes. Microsoft's plan comparison lists Teams in Basic, Standard and Premium alike. Microsoft's own sign-up guide also describes a choice between "With Teams" and "Without Teams" versions of its business plans; whether a without-Teams version can be ordered for you depends on what Microsoft offers when you buy, so ask us and we will confirm it on your quotation.

**Does Business Standard include Copilot?** No. Copilot is a paid add-on. Microsoft lists Business Basic, Standard, Premium and Apps for business as plans that can take the Copilot Business add-on, for organisations of up to 300 users on an annual commitment. We quote the combination on [Business Standard with Copilot](/products/microsoft-365-business-standard-with-copilot) and [Business Premium with Copilot](/products/microsoft-365-business-premium-with-copilot).

**Microsoft 365 Apps for business or Business Standard?** Microsoft describes Apps for business as the plan for organisations that need the latest desktop Office apps and OneDrive storage but do not need hosted email or Teams as part of the plan. Business Standard adds hosted email, Teams and the collaboration services. If your people already have email elsewhere, [Microsoft 365 Apps for business](/products/microsoft-365-apps-for-business) can be enough; otherwise Standard is the plan.

**Basic or Standard, in one line:** Basic has the web and mobile Office apps only; Standard adds the installed desktop apps. For the full Business Premium security story, see [what Business Premium includes](/blog/microsoft-365-business-premium-security-you-already-own).

${CTA}`,
    faqs: [
      { question: "Does Microsoft 365 Business Standard include Teams?", answer: "Yes. Microsoft's plan comparison lists Teams in Business Standard. Microsoft's sign-up guide also describes With Teams and Without Teams versions; ask us whether the without-Teams version is available to order and we will confirm it on your quotation." },
      { question: "Does Microsoft 365 Business Standard include Copilot?", answer: "No. Copilot is a paid add-on. Microsoft lists Business Standard as an eligible plan, for organisations of up to 300 users on an annual commitment." },
    ],
  },
  {
    slug: "microsoft-365-e3-vs-e5-for-indian-businesses",
    heading: "## Where Business Premium fits: Business Premium vs E3 vs E5",
    text: `## Where Business Premium fits: Business Premium vs E3 vs E5

**Business Premium vs E3.** Both include Entra ID P1. Business Premium is capped at 300 users and adds Intune Plan 1 and Defender for Business; E3 has no seat cap and adds the enterprise licensing, including Windows Enterprise. If you are under 300 users, Business Premium usually comes first; E3 is the step when you outgrow the cap or need what only the enterprise plans carry.

**Business Premium vs E5.** E5 adds Entra ID P2, the full Defender XDR set and advanced Microsoft Purview features that Business Premium does not carry. Microsoft sells a Defender Suite for Business Premium as a separate purchase that includes some of those security tiers, so the gap is not always all or nothing.

**Business Standard vs E3.** Standard is capped at 300 users and carries Entra ID Free; E3 carries Entra ID P1 and has no cap.

**Business Basic vs E1.** Microsoft's service description lists neither with the installed desktop apps. The difference is the 300-user cap on Basic and the enterprise services around E1.

**Microsoft 365 Apps for enterprise vs Apps for business.** Both give per-user installs on up to five PCs or Macs. Microsoft's feature table lists some extras, such as Excel Spreadsheet Compare, Inquire and Office Telemetry, for Apps for enterprise and not for Apps for business.

Plan contents change, so confirm on the product page. The three Business plans side by side are in [Business Basic vs Standard vs Premium](/blog/microsoft-365-business-basic-vs-standard-vs-premium), and the enterprise range is on [our enterprise plans page](/microsoft-365-enterprise-plans-and-pricing).

${CTA}`,
    faqs: [
      { question: "What is the difference between Microsoft 365 Business Premium and E3?", answer: "Both include Entra ID P1. Business Premium is for up to 300 users and adds Intune Plan 1 and Defender for Business; E3 has no user cap and adds the enterprise licensing, including Windows Enterprise." },
      { question: "Is Business Premium enough, or do I need E5?", answer: "Business Premium suits organisations of up to 300 users. E5 adds Entra ID P2, full Defender XDR and advanced Purview tools, which matter mainly where you must investigate and evidence incidents." },
    ],
  },
  {
    slug: "microsoft-365-basic-vs-business-basic-vs-personal-vs-family",
    heading: "## Microsoft 365 Personal vs Business: which does a company need?",
    text: `## Microsoft 365 Personal vs Business: which does a company need?

**Personal is a home-use plan for one person; Business plans are for companies.** Microsoft states that a Business Basic subscription is for commercial use and intended for business customers, and points individuals to its home and family plans. A Business plan is licensed per user in an organisation, managed by an administrator in the Microsoft 365 admin center, and supports up to 300 users across Basic, Standard, Premium and Apps for business.

In practice that means a company should buy a Business plan: licences can be assigned, reassigned and removed centrally, email runs on your own domain, the invoice carries your company's GST details, and the data sits in your own tenant. A personal plan bought on an employee's own card belongs to that person, not to the company.

Compare the plans on [our business plans page](/microsoft-365-business-plans-and-pricing), and see [Business Basic vs Standard vs Premium](/blog/microsoft-365-business-basic-vs-standard-vs-premium) for the three Business plans.

${CTA}`,
    faqs: [
      { question: "What is the difference between Microsoft 365 Personal and Business?", answer: "Personal is a home-use plan for one person. Business plans are for organisations, licensed per user and managed by an administrator, for up to 300 users." },
      { question: "Can a company use Microsoft 365 Personal for its staff?", answer: "It is a home plan, and Microsoft says Business plans are the ones intended for business customers. A company should buy a Business plan so the licences, email and data are managed centrally." },
    ],
  },
];

export const m365ComparisonPosts: ContentMigration = {
  id: "2026-12-m365-comparison-posts",
  describe: "three new Microsoft 365 comparison articles and sections added to three existing ones",

  async apply(prisma) {
    const notes: string[] = [];
    const now = new Date();

    for (const post of SEO_POSTS.filter((entry) => NEW_SLUGS.includes(entry.slug))) {
      const existing = await prisma.blogPost.findUnique({ where: { slug: post.slug }, select: { id: true } });
      if (!existing) {
        await prisma.blogPost.create({
          data: {
            slug: post.slug,
            title: post.title,
            excerpt: post.excerpt,
            body: post.body,
            category: post.category,
            tags: post.tags,
            readMinutes: post.readMinutes,
            status: "PUBLISHED",
            publishedAt: now,
          },
        });
        notes.push(`/blog/${post.slug} published`);
      }
      const topic = `blog:${post.slug}`;
      if ((await prisma.faq.count({ where: { topic } })) === 0) {
        await prisma.faq.createMany({ data: post.faqs.map((faq, index) => ({ ...faq, topic, displayOrder: (index + 1) * 10 })) });
      }
    }

    for (const extension of EXTENSIONS) {
      const post = await prisma.blogPost.findUnique({ where: { slug: extension.slug }, select: { id: true, body: true } });
      if (!post) {
        notes.push(`/blog/${extension.slug} not found`);
        continue;
      }
      if (!post.body.includes(extension.heading)) {
        await prisma.blogPost.update({ where: { id: post.id }, data: { body: `${post.body.trimEnd()}\n\n${extension.text}\n` } });
        notes.push(`/blog/${extension.slug} extended`);
      }
      const topic = `blog:${extension.slug}`;
      const have = await prisma.faq.findMany({ where: { topic }, select: { question: true, displayOrder: true } });
      let order = have.reduce((max, faq) => Math.max(max, faq.displayOrder), 0);
      for (const faq of extension.faqs) {
        if (have.some((row) => row.question === faq.question)) continue;
        order += 10;
        await prisma.faq.create({ data: { ...faq, topic, displayOrder: order } });
      }
    }
    return notes.join("; ") || "nothing to change";
  },
};
