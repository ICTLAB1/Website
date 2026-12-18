import type { ContentMigration } from "./types";

/**
 * Prompt 27, E1: the existing "most secure business email" article is optimised for the secure-email searches
 * rather than a second article being written, so two of our pages do not compete for the same phrase.
 *
 * Title and summary are replaced; one section is added, once, with plan-by-plan facts from each brand's own
 * pages (read in December 2026) and links to the email security, data loss prevention and business email pages.
 */
const SLUG = "secure-business-email-providers-india";
const TITLE = "Most Secure Business Email in India: Microsoft 365 vs Google Workspace vs Zoho Mail";
const EXCERPT = "Secure email services for business in India: Microsoft 365, Google Workspace and Zoho Mail on encryption, MFA and phishing. GST invoice on every order.";
const MARKER = "## Which security features come with which plan";

const SECTION = `## Which security features come with which plan

Security features belong to plans, not brands, so this is what the brands' own pages say, plan by plan, when we checked in December 2026. Confirm it on your quotation, because the brands move features between plans.

**Microsoft 365 (Exchange Online).** Built-in anti-spam, anti-malware and anti-phishing protection is included in Business Basic, Standard and Premium. Defender for Office 365 Plan 1, which adds Safe Links, Safe Attachments and impersonation protection, is part of Business Premium and not of Basic or Standard. Every business subscription includes Entra ID Free, whose security defaults ask users for multi-factor sign-in with the Microsoft Authenticator app, and Conditional Access comes with Business Premium. Microsoft lists data loss prevention, sensitivity labels and Purview Message Encryption under Business Premium. The user mailbox is 100 GB on all three Business plans.

**Google Workspace.** Google's pricing page lists phishing and spam protection and 2-Step Verification across its Business editions, and lists S/MIME encryption, data loss prevention and enterprise data regions against its Enterprise editions, not Business Starter, Standard or Plus. Storage is 30 GB per user on Starter, 2 TB on Standard and 5 TB on Plus.

**Zoho Mail.** Zoho states that mail is encrypted both at rest and in transit and describes malware and phishing protection and advanced threat protection on its security page. Its Mail Premium plan lists email retention and eDiscovery tools, with 50 GB of mail storage and 50 GB of retention storage per user, and Mail Lite starts at 5 GB per user.

If you need data loss prevention on Microsoft 365, read our guide to [data loss prevention](/data-loss-prevention). If you want a filtering layer on top of the email service, see [email security](/email-security), and for the full comparison of the three services see [business email hosting in India](/business-email).
`;

export const keywordsE1SecureEmailArticle: ContentMigration = {
  id: "2026-12-keywords-e1-secure-email-article",
  describe: "retitle the secure business email article and add a plan-by-plan security section with links",
  async apply(prisma) {
    const post = await prisma.blogPost.findUnique({ where: { slug: SLUG }, select: { id: true, body: true, title: true, excerpt: true } });
    if (!post) return `/blog/${SLUG} not found.`;
    const data: { title?: string; excerpt?: string; body?: string } = {};
    if (post.title !== TITLE) data.title = TITLE;
    if (post.excerpt !== EXCERPT) data.excerpt = EXCERPT;
    if (!post.body.includes(MARKER)) data.body = `${post.body.trimEnd()}\n\n${SECTION}`;
    if (Object.keys(data).length === 0) return "already up to date.";
    await prisma.blogPost.update({ where: { id: post.id }, data });
    return `updated ${Object.keys(data).join(", ")}.`;
  },
};
