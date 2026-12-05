import { SEO_REFRESHES } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Pages that already appear in Google at positions 5 to 20 and get almost no clicks:
 * better answers and descriptions for six product pages, a plan summary table on the
 * Microsoft 365 article, and new sections and FAQs for the existing "What is a digital licence?" article.
 *
 * Idempotent, and it never overwrites what an administrator wrote: a product description
 * is set only while empty, an FAQ is added only while its question is absent, and the
 * article is changed only while it lacks the new section.
 */
const PRODUCTS: Record<string, { description: string; faqs: Array<{ question: string; answer: string }> }> = {
  "windows-server-2025-standard": {
    description: "Windows Server 2025 Standard price in India: 2-core pack price excl. GST, two VMs per licensed host, CALs explained. Same-day quote with GST invoice from Delhi.",
    faqs: [
      { question: "How much does Windows Server 2025 Standard cost in India?", answer: "A 2-core pack is {{price:windows-server-2025-standard}} excluding GST, or {{gst:windows-server-2025-standard}} including 18% GST, and a 16-core base licence is also listed in the price table on this page. Microsoft's own pricing page quotes Standard and Datacenter as 16-core licences. The prices are indicative and a written quotation fixes them; client access licences are priced separately." },
      { question: "How many virtual machines does Windows Server 2025 Standard cover?", answer: "Microsoft's pricing page says Standard allows two virtual machines, plus one Hyper-V host, per licence, and Datacenter allows unlimited virtual machines. If you run more than two, compare the cost of licensing Standard again for each extra pair against Datacenter." },
      { question: "What is the difference between Windows Server 2025 Standard and Datacenter?", answer: "Both are core-licensed and need Client Access Licences. Microsoft lists the same maximum RAM for both. Standard covers two virtual machines per licence and up to two Hyper-V containers, with Storage Replica limited to one partnership and one resource group with a single 2 TB volume. Datacenter covers unlimited virtual machines and Hyper-V containers, with unlimited Storage Replica." },
    ],
  },
  "windows-server-2025-datacenter": {
    description: "Windows Server 2025 Datacenter price in India: 2-core pack price excl. GST, unlimited VMs per licensed host, CAL needs. Same-day quote with GST invoice.",
    faqs: [
      { question: "How much does Windows Server 2025 Datacenter cost in India?", answer: "A 2-core pack is {{price:windows-server-2025-datacenter}} excluding GST, or {{gst:windows-server-2025-datacenter}} including 18% GST. Microsoft's own pricing page quotes Datacenter as a 16-core licence. The price is indicative and a written quotation fixes it; client access licences are priced separately." },
      { question: "How many virtual machines does Windows Server 2025 Datacenter allow?", answer: "Unlimited virtual machines, plus one Hyper-V host, per licence, according to Microsoft's pricing page. Standard allows two. That is why Datacenter suits heavily virtualised hosts and Standard suits physical or lightly virtualised ones." },
      { question: "Is there a pay-as-you-go option for Windows Server 2025?", answer: "Microsoft's pricing page describes a pay-as-you-go option billed per CPU core and arranged through Azure Arc, for customers without unlimited virtualisation who need capacity for bursts or temporary needs. It is a different route from the core licence on this page, so ask us which fits your case." },
    ],
  },
  "visio-plan-1": {
    description: "Visio Plan 1 vs Plan 2: Plan 1 is web-based Visio. Annual price per user in India excl. GST, what each plan includes, and a same-day quote with GST invoice.",
    faqs: [
      { question: "What is Visio Plan 1?", answer: "Visio Plan 1 is the web and Teams version of Visio, for creating and collaborating on detailed diagrams in a browser. Microsoft lists thousands of shapes and icons, advanced organisation chart layouts, cross-functional flowcharts, mind maps, network, cloud architecture (Azure and AWS), ERD and UML diagrams, shape data and Power BI integration. It includes 2 GB of OneDrive for work or school storage." },
      { question: "What is the difference between Visio Plan 1 and Visio Plan 2?", answer: "Plan 2 adds the Visio desktop app, with offline and local file support, and more advanced diagrams: BPMN 2.0 process diagrams, floor plans, piping and instrumentation, engineering and electrical diagrams, AutoCAD file support, data graphics, Word, Excel and PowerPoint integrations, and two-way data connectivity. Plan 1 is {{annual:visio-plan-1}} and Plan 2 is {{annual:visio-plan-2}} per user." },
      { question: "How much does Visio Plan 1 cost in India?", answer: "{{annual:visio-plan-1}}, or {{gst:visio-plan-1}} including 18% GST, per user on an annual subscription. The price is indicative and a written quotation fixes it." },
      { question: "Is Visio included in Microsoft 365?", answer: "A lightweight Visio web app is included in Microsoft 365 commercial plans, for viewing, editing and creating basic diagrams. Microsoft lists Business Basic, Standard and Premium among the plans that include it. It needs a work or school account. Plan 1 adds the richer shape sets and diagram types." },
      { question: "Can I edit Visio files offline with Plan 1?", answer: "No. Plan 1 is the web version of Visio and needs an internet connection. Microsoft says offline and local file support come with the Visio desktop app, which is part of Visio Plan 2." },
    ],
  },
  "visio-plan-2": {
    description: "What is Visio Plan 2? Visio web and desktop apps per user. Annual price in India excl. GST, Plan 1 vs Plan 2 differences, and a same-day quote with GST invoice.",
    faqs: [
      { question: "What is Visio Plan 2?", answer: "Visio Plan 2 gives each user the Visio web and Teams apps plus the Visio desktop app, for the most complete diagramming and data visualisation. Microsoft lists more than 250,000 shapes, advanced process diagrams with BPMN 2.0 support, floor plans, piping and instrumentation, engineering and electrical diagrams, AutoCAD file support, data graphics and data connectivity with two-way sync." },
      { question: "What is the difference between Visio Plan 2 and Visio Plan 1?", answer: "Plan 1 is the web version of Visio. Plan 2 adds the desktop app with offline and local file support, plus advanced diagram types and integrations. Plan 2 is {{annual:visio-plan-2}} and Plan 1 is {{annual:visio-plan-1}} per user." },
      { question: "How much does Visio Plan 2 cost in India?", answer: "{{annual:visio-plan-2}}, or {{gst:visio-plan-2}} including 18% GST, per user on an annual subscription. The price is indicative and a written quotation fixes it." },
      { question: "Does Visio Plan 2 include the desktop app?", answer: "Yes. Plan 2 includes the Visio desktop app as well as the web app. Microsoft notes that data linking, which connects diagram shapes to sources such as Excel workbooks, SharePoint lists and SQL Server, is available through the desktop app, while the web app can view data-linked diagrams." },
      { question: "Can Visio Plan 2 open AutoCAD drawings?", answer: "Plan 2 lists AutoCAD file support, including import for the DWG format, in Microsoft's plan comparison. Check the files you plan to bring in against the current feature list before buying for a whole team." },
    ],
  },
  "autodesk-arnold": {
    description: "Autodesk Arnold rendering licence options in India: annual named-user price excl. GST, how studios count seats, and a same-day GST-invoice quote from Delhi.",
    faqs: [
      { question: "How much does Autodesk Arnold cost in India?", answer: "{{annual:autodesk-arnold}}, or {{gst:autodesk-arnold}} including 18% GST, per seat on an annual named-user subscription. The price is indicative and a written quotation fixes it." },
      { question: "What are the enterprise licence options for Arnold rendering?", answer: "Our catalogue lists Arnold as an annual named-user subscription, one seat per person who renders. Arnold is also included with the 3ds Max subscription for work on the artist's machine. If you render large batches across many machines, tell us your render capacity at quotation stage: that is a separate question from artist seats, and we confirm the options available on the written quotation." },
    ],
  },
  "autodesk-advance-steel": {
    description: "Autodesk Advance Steel licence in India: 3D steel detailing software. Contact for current pricing and get a same-day written quote with a GST invoice.",
    faqs: [
      { question: "What is Autodesk Advance Steel?", answer: "Advance Steel is 3D modelling software for steel detailing. Tell us how many detailers will use it and we will quote the seats together." },
      { question: "How much does Advance Steel cost in India?", answer: "We do not list a fixed price for Advance Steel. Contact us for current pricing and use the quote button on this page: we reply with a written quotation including GST." },
      { question: "How is Advance Steel licensed?", answer: "We confirm the licence type, term and number of seats on the written quotation, so the licence matches how your team works. Send us the number of people who will use it." },
      { question: "Is Advance Steel part of the AEC Collection?", answer: "We list Advance Steel as a separate product. Autodesk changes collection contents between releases, so ask us to check the current AEC Collection edition before you buy both." },
    ],
  },
};

/** Earlier descriptions that are replaced; anything else an administrator wrote is kept. */
const OLD_DESCRIPTIONS: Record<string, string> = {
  "visio-plan-1": "Visio Plan 1 for Indian businesses: browser-based diagramming with 2 GB of OneDrive storage, licensed per user. Quoted in INR with a GST invoice.",
  "visio-plan-2": "Microsoft Visio Plan 2, with both the desktop application and the web edition, licensed per user on an annual subscription and quoted in INR with GST.",
};

const M365_SLUG = "what-is-microsoft-365-plans-apps-price-india";
const M365_MARKER = "Every Microsoft 365 plan at a glance";
const M365_OLD_HEADING = "## What is Microsoft 365, and how is it different from Office?";
const M365_NEW_HEADING = "## What is M365 (Microsoft 365), and how is it different from Office?";
const M365_SUMMARY = "## Every Microsoft 365 plan at a glance (M365 summary)\n\nM365 is the short name for Microsoft 365. Each plan links to its page for the price and a quote form. The Business family is capped at 300 users in total; the Enterprise family has no cap.\n\n| Plan | Family | Installed desktop Office apps | What sets it apart | Page |\n|---|---|---|---|---|\n| Business Basic | Business | No (web and mobile apps) | Email, Teams, SharePoint and OneDrive, no installed apps | [Microsoft 365 Business Basic](/products/microsoft-365-business-basic) |\n| Business Standard | Business | Yes | Adds the installed apps to Basic | [Microsoft 365 Business Standard](/products/microsoft-365-business-standard) |\n| Business Premium | Business | Yes | Standard plus Defender for Business and Office 365 Plan 1 | [Microsoft 365 Business Premium](/products/microsoft-365-business-premium) |\n| Apps for business | Business | Yes | Installed apps and cloud services, no Exchange mailbox | [Microsoft 365 Apps for business](/products/microsoft-365-apps-for-business) |\n| E3 | Enterprise | Yes | No 300-user cap | [Microsoft 365 E3](/products/microsoft-365-e3) |\n| E5 | Enterprise | Yes | Adds Defender for Office 365 and Power BI, which Microsoft lists in E5 and not E3 | [Microsoft 365 E5](/products/microsoft-365-e5) |\n| F3 | Enterprise (frontline) | See the plan page | Built for frontline workers | [Microsoft 365 F3](/products/microsoft-365-f3) |\n\nBusiness Standard was formerly Office 365 Business Premium, per Microsoft's plan documentation.\n\n";

const REFRESH_SLUGS = ["what-is-a-digital-licence"];

export const pageOneLift: ContentMigration = {
  id: "2026-12-page-one-lift",
  describe: "descriptions and FAQs for six product pages, a plan table on the Microsoft 365 article, and new sections for the digital licence article",

  async apply(prisma) {
    const notes: string[] = [];

    for (const [slug, data] of Object.entries(PRODUCTS)) {
      const product = await prisma.product.findUnique({ where: { slug }, select: { id: true, seoDescription: true } });
      if (!product) {
        notes.push(`${slug} not found`);
        continue;
      }
      if (!product.seoDescription?.trim() || product.seoDescription.trim() === OLD_DESCRIPTIONS[slug]) {
        await prisma.product.update({ where: { id: product.id }, data: { seoDescription: data.description } });
      }
      const existing = await prisma.faq.findMany({ where: { productId: product.id }, select: { question: true, displayOrder: true } });
      const have = new Set(existing.map((faq) => faq.question.trim().toLowerCase()));
      let order = Math.max(100, ...existing.map((faq) => faq.displayOrder)) + 10;
      let added = 0;
      for (const faq of data.faqs) {
        if (have.has(faq.question.trim().toLowerCase())) continue;
        await prisma.faq.create({ data: { question: faq.question, answer: faq.answer, productId: product.id, displayOrder: order } });
        order += 10;
        added += 1;
      }
      notes.push(`${slug}: ${added} FAQs added`);
    }

    const m365 = await prisma.blogPost.findUnique({ where: { slug: M365_SLUG }, select: { id: true, body: true } });
    if (m365 && !m365.body.includes(M365_MARKER)) {
      let body = m365.body;
      if (body.includes(M365_OLD_HEADING)) {
        body = body.replace(M365_OLD_HEADING, `${M365_SUMMARY}${M365_NEW_HEADING}`);
      } else {
        const at = body.indexOf("\n## ");
        body = at === -1 ? `${body.trimEnd()}\n\n${M365_SUMMARY}` : `${body.slice(0, at + 1)}${M365_SUMMARY}${body.slice(at + 1)}`;
      }
      await prisma.blogPost.update({ where: { id: m365.id }, data: { body, updatedAt: new Date() } });
      notes.push("Microsoft 365 article: plan table added");
    }

    // The digital licence article already exists at this address (and is indexed), so it is extended, not replaced:
    // its new sections are appended once, and its FAQs become rows, which the page lists and puts in FAQPage markup.
    for (const refresh of SEO_REFRESHES.filter((entry) => REFRESH_SLUGS.includes(entry.slug))) {
      const post = await prisma.blogPost.findUnique({ where: { slug: refresh.slug }, select: { id: true, body: true } });
      if (!post) {
        notes.push(`/blog/${refresh.slug} not found`);
        continue;
      }
      const marker = refresh.appendBody.trim().slice(0, 80);
      if (!post.body.includes(marker)) {
        await prisma.blogPost.update({
          where: { id: post.id },
          data: { body: `${post.body.trimEnd()}\n\n${refresh.appendBody.trim()}`, updatedAt: new Date() },
        });
        notes.push(`/blog/${refresh.slug} extended`);
      }
      const topic = `blog:${refresh.slug}`;
      if ((await prisma.faq.count({ where: { topic } })) === 0) {
        await prisma.faq.createMany({ data: refresh.faqs.map((faq, index) => ({ ...faq, topic, displayOrder: (index + 1) * 10 })) });
        notes.push(`/blog/${refresh.slug}: ${refresh.faqs.length} FAQs added`);
      }
    }

    return notes.join("; ");
  },
};
