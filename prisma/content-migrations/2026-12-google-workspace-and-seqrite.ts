import { createHash } from "node:crypto";
import type { ContentMigration } from "./types";

/**
 * Google Workspace and Seqrite are sold (confirmed by TechZoid, 5 Dec 2026); Veeam is not.
 *
 * - Adds the four Google Workspace plan products and the Seqrite endpoint security product, all
 *   quote-only (price zero, which the catalogue reads as "quoted on request").
 * - Adds the /google-workspace hub page with its plan table and FAQs.
 * - Sets the Google Workspace brand's partner label to the words TechZoid gave: "Google Workspace partner".
 * - Corrects sentences that said TechZoid does not sell Google Workspace, by exact-text replacement.
 * - Adds the two-way migration FAQs to the email migration service.
 * - Removes Veeam from the backup service's technology list and soft-deletes the Veeam brand if it has no products.
 *
 * Idempotent, and it never overwrites an administrator's edit: a page, product or FAQ is created only while
 * absent, a sentence is replaced only while its old text is still there, and a partner label is set only while empty.
 */

type Section = [string, number, Record<string, unknown>];
const HUB_TITLE = "Google Workspace India – Plans, Quote & Migration | TechZoid";
const HUB_DESC = "Google Workspace in India: Business Starter, Standard, Plus and Enterprise compared, quoted on request by a partner. GST invoice supplied. Get a quote today.";
const HUB_SECTIONS: Section[] = [["HERO", 10, {"tone": "dark", "eyebrow": "Google Workspace partner", "headline": "Google Workspace for business in India", "subheadline": "Business Starter, Business Standard, Business Plus and Enterprise, quoted on request, with a GST invoice and migration in both directions.", "primaryCta": {"href": "/enquiry", "label": "Get a Google Workspace quote"}, "secondaryCta": {"href": "/services/email-migration", "label": "Email migration"}, "showSearch": false}], ["RICH_TEXT", 20, {"heading": "What Google Workspace is", "markdown": "Google Workspace is Google's business suite. Each person gets Gmail on your own domain, Calendar, Chat, Meet, Drive, and Docs, Sheets, Slides and Vids in the browser, and an administrator manages every account from one console. Companies choose it for live shared documents, simple administration and email that behaves the same on every device.\n\nTechZoid is a Google Workspace partner and sells all four plans. We quote them on request rather than listing a price, because the amount depends on the plan, the number of users and the term. Send your user count and domain through the quote button and we reply with a written quotation, with the GST position stated."}], ["COMPARISON_TABLE", 30, {"heading": "Google Workspace plans compared", "description": "Limits and features as listed on Google's Workspace pricing and edition comparison pages, 5 December 2026. Google updates its plans, so we confirm the current position on your quotation.", "columns": ["Business Starter", "Business Standard", "Business Plus", "Enterprise"], "groups": [{"heading": "Limits", "rows": [{"label": "Maximum users", "cells": [{"note": "Up to 300"}, {"note": "Up to 300"}, {"note": "Up to 300"}, {"note": "No limit"}]}, {"label": "Pooled storage per user", "cells": [{"note": "30 GB"}, {"note": "2 TB"}, {"note": "5 TB"}, {"note": "5 TB or more"}]}, {"label": "Meet participants", "cells": [{"note": "100"}, {"note": "150"}, {"note": "500"}, {"note": "1,000"}]}]}, {"heading": "Email and collaboration", "rows": [{"label": "Custom business email on your domain", "cells": ["yes", "yes", "yes", "yes"]}, {"label": "Phishing and spam protection", "cells": ["yes", "yes", "yes", "yes"]}, {"label": "Calendar, Chat, Docs, Sheets, Slides, Vids", "cells": ["yes", "yes", "yes", "yes"]}, {"label": "Meeting recordings saved to Drive", "cells": ["no", "yes", "yes", "yes"]}, {"label": "Appointment booking pages", "cells": ["no", "yes", "yes", "yes"]}]}, {"heading": "Security and management", "rows": [{"label": "2-step verification, group-based policies", "cells": ["yes", "yes", "yes", "yes"]}, {"label": "Endpoint management", "cells": [{"note": "Fundamental"}, {"note": "Fundamental"}, {"note": "Advanced"}, {"note": "Enterprise"}]}, {"label": "S/MIME email encryption", "cells": ["no", "no", "no", "yes"]}, {"label": "Data loss prevention (DLP)", "cells": ["no", "no", "no", "yes"]}, {"label": "Context-aware access", "cells": ["no", "no", "no", "yes"]}, {"label": "Enterprise data regions", "cells": ["no", "no", "no", "yes"]}]}]}], ["PRODUCT_GRID", 40, {"heading": "Google Workspace plans", "source": "manual", "slugs": ["google-workspace-business-starter", "google-workspace-business-standard", "google-workspace-business-plus", "google-workspace-enterprise"], "limit": 4}], ["RICH_TEXT", 50, {"heading": "Which plan suits whom", "markdown": "**[Business Starter](/products/google-workspace-business-starter)** suits small offices and start-ups that need professional email on their own domain and shared documents, with up to 300 users.\n\n**[Business Standard](/products/google-workspace-business-standard)** suits teams that record meetings, hold larger calls or keep many files in Drive. It adds 2 TB of pooled storage per user and meetings of up to 150 participants.\n\n**[Business Plus](/products/google-workspace-business-plus)** suits organisations that need 5 TB per user, meetings of up to 500 participants and advanced management of company devices.\n\n**[Enterprise](/products/google-workspace-enterprise)** suits organisations above 300 users, and teams that need data loss prevention, S/MIME encryption, context-aware access or enterprise data regions."}], ["RICH_TEXT", 60, {"heading": "Google Workspace, Microsoft 365 or Zoho?", "markdown": "The deciding question is how your people work today. Teams that live in Outlook, Word and Excel, or that need Teams and device management, usually fit [Microsoft 365](/microsoft-365). Teams that work in the browser and edit documents together live usually fit Google Workspace. Organisations that only need dependable email at a lower cost look at [Zoho Mail](/zoho-mail).\n\nWe sell all three, so the advice does not depend on which one we push. Our guide to [Microsoft 365 or Google Workspace for an Indian SME](/blog/microsoft-365-versus-google-workspace-for-indian-smes) sets out the trade-offs, and the [business email guide](/business-email) compares the three side by side."}], ["RICH_TEXT", 70, {"heading": "Migration in both directions", "markdown": "We move mail, calendar and contacts **to Google Workspace** from Microsoft 365, Zoho Mail or other mail systems, and **from Google Workspace** to Microsoft 365 or Zoho. People keep working while the mail is copied, and the final step is changing your domain's mail records so new mail lands in the new system.\n\nWhat needs planning is not the mailboxes but what is attached to them: shared mailboxes, delegate permissions, forwarding rules, distribution lists and the sharing structure of Drive, which does not map one-to-one to SharePoint permissions. See our [email migration service](/services/email-migration)."}], ["FAQ", 80, {"source": "page", "items": [], "heading": "Google Workspace questions"}], ["LINK_LIST", 90, {"heading": "Related pages", "layout": "cards", "items": [{"href": "/business-email", "label": "Business email in India"}, {"href": "/brands/google-workspace", "label": "Google Workspace brand page"}, {"href": "/services/email-migration", "label": "Email migration service"}, {"href": "/zoho-mail", "label": "Zoho Mail"}, {"href": "/microsoft-365", "label": "Microsoft 365"}]}], ["CTA_BANNER", 100, {"heading": "Get a Google Workspace quotation", "body": "Tell us the plan you are considering, the number of users and your domain. We reply with a written quotation and the GST position stated.", "primaryCta": {"href": "/enquiry", "label": "Get a quote"}, "secondaryCta": {"href": "/contact", "label": "Talk to a specialist"}, "tone": "dark"}]];
const HUB_FAQS: Array<[string, string]> = [["Does TechZoid sell Google Workspace?", "Yes. TechZoid is a Google Workspace partner and sells all four plans: Business Starter, Business Standard, Business Plus and Enterprise. They are quoted on request."], ["How much does Google Workspace cost in India?", "We quote it on request, so no price is shown on the website. The price depends on the plan, the number of users and the term. Send your user count and domain and we reply with a written quotation, with the GST position stated."], ["What is the difference between the Google Workspace plans?", "Mainly storage, meeting size and security features. Google lists 30 GB, 2 TB, 5 TB and 5 TB or more of pooled storage per user, and meetings of up to 100, 150, 500 and 1,000 participants, across Starter, Standard, Plus and Enterprise. See the comparison table above."], ["How many users can I have?", "Google sells Business Starter, Standard and Plus for a maximum of 300 users. Enterprise has no minimum or maximum number of users."], ["Is there a free Google Workspace trial?", "Google's pricing page lists a 14-day trial. Availability and terms are Google's. Ask us how a trial fits with buying through TechZoid."], ["Can you migrate us from Microsoft 365 or Zoho Mail to Google Workspace?", "Yes. We migrate mail, calendar and contacts to Google Workspace from Microsoft 365, Zoho Mail and other mail systems, and from Google Workspace to Microsoft 365 or Zoho. See our [email migration service](/services/email-migration)."], ["Is Google Workspace better than Microsoft 365?", "Neither is better for everyone. Browser-first teams that edit documents together often prefer Google Workspace; teams that depend on desktop Office apps and Teams often prefer Microsoft 365. We sell both, and compare them in our guide."], ["Do you provide a GST invoice for Google Workspace?", "Yes. The quotation states the GST position and every purchase comes with a GST invoice."]];
const PRODUCTS: Array<[string, string, string, string[], string[], number]> = [["google-workspace-business-starter", "Google Workspace Business Starter", "Entry Google Workspace plan: custom email, Calendar, Chat and Meet, with 30 GB pooled storage per user.", ["Custom business email on your own domain", "30 GB of pooled storage per user, per Google", "Meet with up to 100 participants", "Up to 300 users"], ["Google Workspace Business Starter", "Google Workspace Business Starter India", "Google Workspace price India"], 60], ["google-workspace-business-standard", "Google Workspace Business Standard", "Mid Google Workspace plan: 2 TB pooled storage per user and Meet recordings saved to Drive.", ["Everything in Business Starter", "2 TB of pooled storage per user, per Google", "Meet with up to 150 participants and recordings saved to Drive", "Up to 300 users"], ["Google Workspace Business Standard", "Google Workspace Business Standard India"], 55], ["google-workspace-business-plus", "Google Workspace Business Plus", "Top Business plan: 5 TB pooled storage per user, Meet with 500 participants and Advanced endpoint management.", ["Everything in Business Standard", "5 TB of pooled storage per user, per Google", "Meet with up to 500 participants", "Advanced endpoint management"], ["Google Workspace Business Plus", "Google Workspace Business Plus India"], 50], ["google-workspace-enterprise", "Google Workspace Enterprise", "Google Workspace for larger organisations: no user limit, data loss prevention, S/MIME and enterprise data regions.", ["Everything in Business Plus", "No minimum or maximum number of users", "Data loss prevention and context-aware access", "Enterprise data regions and S/MIME encryption"], ["Google Workspace Enterprise", "Google Workspace Enterprise India"], 45]];
const SEQRITE: [string, string, string, string[], string[], number] = ["seqrite-endpoint-security", "Seqrite Endpoint Security", "Seqrite business endpoint protection, cloud management and EDR, quoted by device count and term.", ["Machine-learning malware and ransomware protection, per Seqrite", "Central management of protected devices", "Cloud-managed edition and EDR available", "Quoted by device count and term"], ["Seqrite", "Seqrite antivirus", "Seqrite endpoint security India"], 40];
const WORDING: Array<{ file: string; old: string; new: string }> = [{"file": "blog-secure-business-email-providers-india", "old": "We do not list Google Workspace or Proton, so statements about them are widely documented general behaviour.", "new": "Statements about Google Workspace and Proton describe widely documented general behaviour."}, {"file": "blog-secure-business-email-providers-india", "old": "For Google Workspace and Proton, get current pricing from the providers; we do not quote them.", "new": "Google Workspace is quoted on request by TechZoid; for Proton, get current pricing from Proton."}, {"file": "blog-secure-business-email-providers-india", "old": "We supply Microsoft 365 and Zoho, and we will say plainly if Google Workspace or Proton suits you better; for those we advise only and do not resell them.", "new": "We supply Microsoft 365, Google Workspace and Zoho, and we will say plainly if Proton or another option suits you better; Proton we advise on but do not resell."}, {"file": "blog-secure-business-email-providers-india", "old": "No. We supply Microsoft 365 and Zoho Mail and Workplace. For Google Workspace or Proton we advise on choice and migration only, and we will say if one of them fits you better than what we sell.", "new": "Google Workspace, yes: we are a Google Workspace partner, quote all plans on request and migrate mail to and from Microsoft 365 and Zoho Mail. Proton, no: we supply Microsoft 365, Google Workspace and Zoho Mail and Workplace, and advise on Proton choice and migration only."}, {"file": "blog-what-is-business-email-hosting-india", "old": "We do not list Google Workspace in our catalogue, so we cannot quote it. If you are leaning towards it, our [business email guide](/business-email) still explains how it compares, and we can move you to one of the providers we do supply if you prefer.", "new": "TechZoid is a Google Workspace partner. We quote Business Starter, Business Standard, Business Plus and Enterprise on request, and we migrate mail to and from Google Workspace; see [Google Workspace](/google-workspace) and the [business email guide](/business-email)."}, {"file": "blog-top-10-cloud-computing-services-india", "old": "What we do sell is Microsoft Azure consumption, Microsoft 365, and Zoho, Adobe and Autodesk licences", "new": "What we do sell is Microsoft Azure consumption, Microsoft 365, Google Workspace, and Zoho, Adobe and Autodesk licences"}, {"file": "blog-top-10-cloud-computing-services-india", "old": "Software such as Veeam and [Acronis](/brands/acronis) can send copies to cloud storage", "new": "Backup software such as [Acronis](/brands/acronis) can send copies to cloud storage"}, {"file": "category-business-email", "old": "We quote Google Workspace on request rather than listing a price, because the right edition and term depend on how many users you have and how quickly that number moves. Send us the number of users and the domain and we return a written quotation with the GST position stated.", "new": "TechZoid is a Google Workspace partner and sells all four plans, Business Starter, Business Standard, Business Plus and Enterprise. We quote them on request rather than listing a price, because the right plan and term depend on how many users you have and how quickly that number moves. Send us the number of users and the domain and we return a written quotation with the GST position stated. See [Google Workspace](/google-workspace) for the plans."}, {"file": "category-business-email", "old": "If you later need to move to Microsoft, we run that migration: mail, calendar and contacts move cleanly, while the sharing structure of Drive needs planning because it does not map one-to-one to SharePoint permissions.", "new": "We migrate in both directions: to Google Workspace from Microsoft 365, Zoho Mail or other mail, and from Google Workspace to Microsoft 365 or Zoho. Mail, calendar and contacts move cleanly, while the sharing structure of Drive needs planning because it does not map one-to-one to SharePoint permissions."}, {"file": "category-business-email", "old": "Exchange Online and Google Workspace are quoted to your number of users and term. A written quotation fixes the price.", "new": "Exchange Online and Google Workspace are quoted on request, to your number of users and term. A written quotation fixes the price."}, {"file": "category-business-email", "old": "Exchange Online and Google Workspace are quoted to your user count and term.", "new": "Exchange Online and Google Workspace are quoted on request, to your user count and term."}];

const MIGRATION_FAQS: Array<[string, string]> = [
  ["Can you migrate us to Google Workspace?", "Yes. We move mail, calendar and contacts to Google Workspace from Microsoft 365, Zoho Mail and other mail systems. We plan the change of your domain's mail records and any shared mailboxes with you first."],
  ["Can you move us from Google Workspace to Microsoft 365 or Zoho?", "Yes. Mail, calendar, contacts and Drive content can move to Exchange Online and SharePoint or to Zoho. The part that needs planning is the Drive sharing structure, which does not map one-to-one to SharePoint permissions."],
];

const sku = (slug: string, prefix: string) => `${prefix}-${createHash("sha1").update(slug).digest("hex").slice(0, 8).toUpperCase()}`;

export const googleWorkspaceAndSeqrite: ContentMigration = {
  id: "2026-12-google-workspace-and-seqrite",
  describe: "Google Workspace and Seqrite pages, Google partner label, wording corrections, two-way migration FAQs, Veeam removed",

  async apply(prisma) {
    const notes: string[] = [];

    // 1. Products ------------------------------------------------------------------------------------------
    const makeProduct = async (entry: [string, string, string, string[], string[], number], brandSlug: string, categorySlug: string, skuPrefix: string, note: string) => {
      const [slug, name, shortDescription, features, keywords, popularity] = entry;
      if (await prisma.product.findUnique({ where: { slug }, select: { id: true } })) return;
      const brand = await prisma.brand.findUnique({ where: { slug: brandSlug }, select: { id: true } });
      const category = await prisma.category.findUnique({ where: { slug: categorySlug }, select: { id: true } });
      if (!brand || !category) {
        notes.push(`${slug}: missing brand or category`);
        return;
      }
      await prisma.product.create({
        data: {
          slug, name, shortDescription,
          description: `${shortDescription}\n\n${note}`,
          brandId: brand.id, categoryId: category.id,
          status: "ACTIVE", availability: "ON_REQUEST", purchaseMode: "ENQUIRY", popularity,
          features, compatibility: [], keywords,
          variants: { create: [{ sku: sku(slug, skuPrefix), name: `${name}, quoted on request`, licenceType: "SUBSCRIPTION_ANNUAL", audience: "COMMERCIAL", termMonths: 12, seats: 1, isDefault: true, currency: "INR", listPriceMinor: 0, gstRatePercent: 18 }] },
        },
      });
      notes.push(`${slug} created`);
    };
    for (const entry of PRODUCTS) await makeProduct(entry, "google-workspace", "email-collaboration", "GWS", "Quoted on request: the price depends on the plan, the number of users and the term. A written quotation states the GST position, and the purchase comes with a GST invoice.");
    await makeProduct(SEQRITE, "quick-heal", "endpoint-protection", "SEQ", "Quoted on request, by number of devices, edition and term. A written quotation states the GST position, and the purchase comes with a GST invoice.");

    // 2. The /google-workspace hub page ------------------------------------------------------------------------
    if (!(await prisma.page.findUnique({ where: { slug: "google-workspace" }, select: { id: true } }))) {
      const brand = await prisma.brand.findUnique({ where: { slug: "google-workspace" }, select: { id: true } });
      const page = await prisma.page.create({
        data: {
          slug: "google-workspace", title: HUB_TITLE, description: HUB_DESC,
          keywords: ["google workspace", "google workspace india", "google workspace price", "google workspace business starter", "google workspace partner"],
          status: "PUBLISHED", publishedAt: new Date(), faqTopic: "page:google-workspace", brandId: brand?.id ?? null,
          breadcrumb: [{ href: "/", label: "Home" }, { href: "/business-email", label: "Business email" }, { label: "Google Workspace" }],
        },
      });
      for (const [type, displayOrder, data] of HUB_SECTIONS) {
        await prisma.pageSection.create({ data: { pageId: page.id, type: type as never, displayOrder, data: data as never } });
      }
      notes.push("/google-workspace created");
    }
    if ((await prisma.faq.count({ where: { topic: "page:google-workspace" } })) === 0) {
      await prisma.faq.createMany({ data: HUB_FAQS.map(([question, answer], index) => ({ question, answer, topic: "page:google-workspace", displayOrder: (index + 1) * 10 })) });
    }

    // 3. Partner label, only while empty --------------------------------------------------------------------------
    const gw = await prisma.brand.findFirst({ where: { slug: "google-workspace", deletedAt: null }, select: { id: true, partnerLabel: true } });
    if (gw && !gw.partnerLabel?.trim()) {
      await prisma.brand.update({ where: { id: gw.id }, data: { partnerLabel: "Google Workspace partner", partnerConfirmedAt: new Date("2026-12-05"), partnerPublic: true } });
      notes.push("Google Workspace partner label set");
    }

    // 4. Wording corrections: exact text only --------------------------------------------------------------------------
    let fixed = 0;
    for (const change of WORDING) {
      const posts = await prisma.blogPost.findMany({ where: { body: { contains: change.old } }, select: { id: true, body: true } });
      for (const post of posts) {
        await prisma.blogPost.update({ where: { id: post.id }, data: { body: post.body.split(change.old).join(change.new) } });
        fixed += 1;
      }
      const faqs = await prisma.faq.findMany({ where: { answer: { contains: change.old } }, select: { id: true, answer: true } });
      for (const faq of faqs) {
        await prisma.faq.update({ where: { id: faq.id }, data: { answer: faq.answer.split(change.old).join(change.new) } });
        fixed += 1;
      }
    }
    if (fixed) notes.push(`${fixed} sentence(s) corrected`);

    // 5. Email migration service: both directions ------------------------------------------------------------------------
    const service = await prisma.service.findUnique({ where: { slug: "email-migration" }, select: { id: true } });
    if (service) {
      const existing = await prisma.faq.findMany({ where: { serviceId: service.id }, select: { question: true, displayOrder: true } });
      const have = new Set(existing.map((faq) => faq.question.trim().toLowerCase()));
      let order = Math.max(100, ...existing.map((faq) => faq.displayOrder)) + 10;
      for (const [question, answer] of MIGRATION_FAQS) {
        if (have.has(question.toLowerCase())) continue;
        await prisma.faq.create({ data: { question, answer, serviceId: service.id, displayOrder: order } });
        order += 10;
      }
    }

    // 6. Veeam is not sold ---------------------------------------------------------------------------------------------------
    const backup = await prisma.service.findUnique({ where: { slug: "backup-disaster-recovery" }, select: { id: true, technologies: true } });
    if (backup?.technologies.includes("Veeam")) {
      await prisma.service.update({ where: { id: backup.id }, data: { technologies: backup.technologies.filter((item) => item !== "Veeam") } });
      notes.push("Veeam removed from the backup service");
    }
    const veeam = await prisma.brand.findFirst({ where: { slug: "veeam", deletedAt: null }, select: { id: true, _count: { select: { products: true } } } });
    if (veeam && veeam._count.products === 0) {
      await prisma.brand.update({ where: { id: veeam.id }, data: { deletedAt: new Date() } });
      notes.push("Veeam brand hidden");
    }

    return notes.join("; ") || "nothing to change";
  },
};
