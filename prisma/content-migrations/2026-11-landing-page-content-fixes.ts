import type { ContentMigration } from "./types";

/**
 * Three content mistakes on pages that Google Ads traffic lands on.
 *
 * 1. `/microsoft-365` said the plan prices were "per user per month equivalent"
 *    while every figure on the page is per user per year. The cards now print the
 *    monthly figure themselves (computed, in code), so the sentence is replaced
 *    with one that says what the numbers are.
 * 2. Two Microsoft 365 FAQ answers — moving a tenant to CSP billing, and the
 *    300-seat cap on the Business plans — were stored against the Microsoft
 *    *brand*, and a brand's FAQs appear on every page of that brand. So they
 *    showed on Windows Server, SQL Server, Office LTSC and ~70 product pages.
 *    They are moved to a `microsoft-365` topic, attached to the Microsoft 365
 *    pages, and copied onto the Microsoft 365 / Office 365 products they are true
 *    for.
 * 3. `/windows-server` gets its own six questions in place of the brand's. The one
 *    Windows Server question in that brand set ("client access") is scoped to the
 *    Windows Server products the same way, so it stops appearing on Microsoft 365
 *    and SQL Server pages.
 *
 * Idempotent: each step looks for its own result before acting, and touches only
 * the rows it names. No product, price or order is read or written.
 */

const OLD_PLANS_NOTE = "All prices are per user per month equivalent, exclusive of GST, on annual commitment.";
const NEW_PLANS_NOTE =
  "Prices are per user per year, shown with the monthly equivalent (annual ÷ 12), plus GST, on annual commitment.";

const MOVED_QUESTIONS = [
  "Can you transfer our existing Microsoft tenant to your billing?",
  "Is there a seat limit on the Business plans?",
] as const;

const SERVER_QUESTION = "Do Windows Server licences include client access?";
const SERVER_TOPIC = "windows-server";

const TOPIC = "microsoft-365";
const M365_PAGES = ["microsoft-365", "microsoft-365/business-premium", "microsoft-365/business-standard"];

const WINDOWS_SERVER_FAQS = [
  {
    question: "How is Windows Server 2025 licensed?",
    answer:
      "Per physical core. Every server needs at least 16 core licences, with a minimum of 8 per processor, and they are sold in packs of 2 cores. You also need CALs for the users or devices that connect.",
  },
  {
    question: "Do I need CALs as well as the server licence?",
    answer:
      "Yes. Each user or device that accesses the server needs a Windows Server CAL. Remote Desktop Services needs RDS CALs on top of those.",
  },
  {
    question: "Standard vs Datacenter: which one do I need?",
    answer:
      "Standard covers 2 virtual machines per fully licensed server. Datacenter covers unlimited virtual machines, so it suits heavily virtualised hosts.",
  },
  {
    question: "Can I buy 2025 and run 2022 or 2019?",
    answer:
      "Downgrade rights apply to volume and CSP perpetual licences, so an earlier version can be run. Our team confirms them for your licence type before you order.",
  },
  {
    question: "User CAL or Device CAL?",
    answer:
      "Choose User CALs when people use several devices. Choose Device CALs for shared machines, such as shift workstations.",
  },
  {
    question: "Do you provide a GST invoice and licence documentation?",
    answer:
      "Yes. You receive a tax invoice, and licence confirmation from Microsoft or the distributor.",
  },
];

export const landingPageContentFixes: ContentMigration = {
  id: "2026-11-landing-page-content-fixes",
  describe:
    "Correct the per-month pricing note, scope two Microsoft 365 FAQs to Microsoft 365 pages, and give /windows-server its own FAQs",
  apply: async (prisma) => {
    const notes: string[] = [];

    // 1. The pricing note -------------------------------------------------------
    const plans = await prisma.pageSection.findMany({ where: { type: "PLANS" }, select: { id: true, data: true } });
    let fixedNotes = 0;
    for (const section of plans) {
      const data = section.data as { description?: string } | null;
      if (data?.description === OLD_PLANS_NOTE) {
        await prisma.pageSection.update({
          where: { id: section.id },
          data: { data: { ...data, description: NEW_PLANS_NOTE } as never },
        });
        fixedNotes += 1;
      }
    }
    notes.push(`${fixedNotes} pricing note(s) corrected`);

    // 2. The two Microsoft 365 FAQs --------------------------------------------
    const brand = await prisma.brand.findUnique({ where: { slug: "microsoft" }, select: { id: true } });
    const moved: Array<{ question: string; answer: string; displayOrder: number }> = [];
    if (brand) {
      const rows = await prisma.faq.findMany({
        where: { brandId: brand.id, question: { in: [...MOVED_QUESTIONS] } },
        select: { id: true, question: true, answer: true, displayOrder: true },
      });
      for (const row of rows) {
        await prisma.faq.update({ where: { id: row.id }, data: { brandId: null, topic: TOPIC } });
        moved.push(row);
      }
    }
    // Rows moved by an earlier run are found by topic instead.
    const alreadyMoved = await prisma.faq.findMany({
      where: { topic: TOPIC, question: { in: [...MOVED_QUESTIONS] } },
      select: { question: true, answer: true, displayOrder: true },
    });
    notes.push(`${moved.length} FAQ(s) moved off the Microsoft brand`);

    const pages = await prisma.page.updateMany({
      where: { slug: { in: M365_PAGES }, faqTopic: null },
      data: { faqTopic: TOPIC },
    });
    notes.push(`${pages.count} page(s) attached to the ${TOPIC} FAQ topic`);

    // The products these answers are true for keep them as their own FAQs.
    const products = await prisma.product.findMany({
      where: {
        deletedAt: null,
        OR: [{ slug: { startsWith: "microsoft-365-" } }, { slug: { startsWith: "office-365-" } }],
      },
      select: { id: true, slug: true },
    });
    let copies = 0;
    for (const product of products) {
      const business = product.slug.startsWith("microsoft-365-business");
      for (const faq of alreadyMoved) {
        // The 300-seat cap is a Business-plan fact; the tenant answer holds for all of them.
        if (faq.question === MOVED_QUESTIONS[1] && !business) continue;
        const exists = await prisma.faq.findFirst({
          where: { productId: product.id, question: faq.question },
          select: { id: true },
        });
        if (exists) continue;
        await prisma.faq.create({
          data: { productId: product.id, question: faq.question, answer: faq.answer, displayOrder: faq.displayOrder },
        });
        copies += 1;
      }
    }
    notes.push(`${copies} product FAQ(s) added`);

    // The Windows Server question, moved the same way.
    if (brand) {
      const row = await prisma.faq.findFirst({
        where: { brandId: brand.id, question: SERVER_QUESTION },
        select: { id: true },
      });
      if (row) await prisma.faq.update({ where: { id: row.id }, data: { brandId: null, topic: SERVER_TOPIC } });
    }
    const server = await prisma.faq.findFirst({
      where: { topic: SERVER_TOPIC, question: SERVER_QUESTION },
      select: { question: true, answer: true, displayOrder: true },
    });
    if (server) {
      const serverProducts = await prisma.product.findMany({
        where: { deletedAt: null, slug: { startsWith: "windows-server-" } },
        select: { id: true },
      });
      let serverCopies = 0;
      for (const product of serverProducts) {
        const exists = await prisma.faq.findFirst({
          where: { productId: product.id, question: server.question },
          select: { id: true },
        });
        if (exists) continue;
        await prisma.faq.create({
          data: { productId: product.id, question: server.question, answer: server.answer, displayOrder: server.displayOrder },
        });
        serverCopies += 1;
      }
      notes.push(`${serverCopies} Windows Server product FAQ(s) added`);
    }

    // 3. /windows-server -------------------------------------------------------
    const windows = await prisma.page.findUnique({ where: { slug: "windows-server" }, select: { id: true } });
    if (windows) {
      const sections = await prisma.pageSection.findMany({
        where: { pageId: windows.id, type: "FAQ" },
        select: { id: true },
      });
      for (const section of sections) {
        await prisma.pageSection.update({
          where: { id: section.id },
          data: { data: { source: "manual", items: WINDOWS_SERVER_FAQS } as never },
        });
      }
      notes.push(`/windows-server: ${sections.length} FAQ block(s) replaced with ${WINDOWS_SERVER_FAQS.length} questions`);
    } else {
      notes.push("/windows-server not found");
    }

    return notes.join("; ");
  },
};
