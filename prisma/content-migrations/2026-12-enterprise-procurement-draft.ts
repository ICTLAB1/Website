import type { ContentMigration } from "./types";

/**
 * One landing page, as a draft: how an organisation buys software licences in India.
 *
 * ## Why this page and no other
 *
 * Of the target search groups for Indian B2B software licensing, three had no page that answers them
 * nationwide: "enterprise software procurement India", "IT software procurement India" and the general
 * "software licensing company India" (the only page for that last one is the Delhi service-area page).
 * Public procurement already has `/gem-software-supplier`; the brand hubs cover Microsoft, Adobe and Autodesk.
 * What nothing covers is the private-sector buyer's question: how do we buy licences properly, whom do we
 * ask for what, and what should be on file afterwards.
 *
 * It maps to "enterprise software procurement India" and "IT software procurement India" only. The
 * broader "software licensing company India" stays with the home page, and every brand and product search
 * stays with its existing owner page, so this adds no second page for any search that already has one. The
 * links below send readers to those owners instead of repeating them.
 *
 * ## Rules followed
 *
 * **Draft.** `status: "DRAFT"`, `publishedAt: null`. Nothing is reachable or in the sitemap until a person
 * publishes it. It makes general statements about buying practice, and the owner should read it first.
 *
 * **No figures.** No price, discount, delivery time, customer count, rating, threshold or percentage appears.
 * The one time commitment, a reply within one working day, is the business's published one.
 *
 * **No new claims about the company.** Nothing about partner levels, certifications, offices or staff. The
 * page describes the steps the business already follows on the site (enquiry, written quotation, GST invoice).
 *
 * Idempotent: creates nothing that already exists, by slug.
 */

const SLUG = "enterprise-software-procurement-india";

const SECTIONS = [
  {
    type: "HERO",
    displayOrder: 10,
    data: {
      tone: "dark",
      eyebrow: "Software procurement",
      headline: "Enterprise software procurement in India, done so it survives an audit",
      subheadline:
        "Most licensing trouble starts at the purchase: the wrong licence basis, a term nobody recorded, or an invoice that does not match who uses the software. This is the order to settle things in.",
      primaryCta: { href: "/enquiry", label: "Request a written quotation" },
      secondaryCta: { href: "/contact", label: "Talk to our team" },
      showSearch: false,
    },
  },
  {
    type: "RICH_TEXT",
    displayOrder: 20,
    data: {
      heading: "What procurement of software actually involves",
      markdown: `Buying software for an organisation is not buying a box. What you receive is a **right to use** it, defined by who may use it, on what, for how long and under which agreement. Procurement is the work of getting that right in writing, once, so that finance, IT and an auditor read the same thing.

That is why a purchase is easier to defend when it starts from the requirement ("forty people who edit documents and attend meetings; one server running our accounts database") than from a product name. The requirement decides the licence basis, and the licence basis decides the price.

We are the supplier, not the publisher. We quote and invoice; the publisher's own terms govern what the licence allows, and where our summary and the publisher's terms differ, the publisher's terms win.`,
    },
  },
  {
    type: "ICON_POINTS",
    displayOrder: 30,
    data: {
      eyebrow: "The order that works",
      heading: "Six things to settle before a purchase order is raised",
      items: [
        { label: "Requirement", detail: "Who needs what, stated as people, devices or servers, not as product names" },
        { label: "Licence basis", detail: "Named user, device or physical core: they are not interchangeable" },
        { label: "Buying model", detail: "Subscription through a cloud programme, a volume agreement, or a perpetual licence" },
        { label: "Term and renewal", detail: "How long it runs, and which budget line pays when it renews" },
        { label: "Documents", detail: "A written quotation, a purchase order against it, and a GST invoice in your entity's name" },
        { label: "Records", detail: "Agreement or enrolment number, portal access and who holds each licence" },
      ],
    },
  },
  {
    type: "RICH_TEXT",
    displayOrder: 40,
    data: {
      heading: "Choosing the buying model",
      markdown: `The same product can often be bought more than one way, and the right way depends on how your organisation runs, not on which is cheapest on a given day.

**Subscriptions through a cloud programme** suit software that changes often and is licensed to people, such as productivity suites and design tools. Adding or removing users is routine. For Microsoft, how this works, and how it compares with an enterprise agreement, is set out on our [Microsoft CSP](/microsoft-csp) and [Microsoft licensing](/microsoft-licensing) pages and in [CSP or Enterprise Agreement?](/blog/csp-vs-enterprise-agreement-which-microsoft-licensing-model).

**Volume agreements** suit larger organisations that want one agreement, one renewal date and portal visibility across the estate.

**Perpetual licences** suit software that must stay on a fixed version, such as a line-of-business system or a locked-down workstation image. There is no renewal, and also no automatic updates.

For design and engineering software, the same questions apply to [Adobe](/adobe) and [Autodesk](/autodesk) subscriptions: named users, term, and who administers the accounts.`,
    },
  },
  {
    type: "KEY_VALUE_LIST",
    displayOrder: 50,
    data: {
      eyebrow: "When you ask any supplier for a quotation",
      heading: "What a comparable quotation states",
      items: [
        { key: "Product and edition", value: "Named exactly, with the licence basis" },
        { key: "Quantity", value: "By licence type, not by headcount or workstation count" },
        { key: "Term", value: "Perpetual, one year or three, and what renewal looks like" },
        { key: "Tax", value: "GST shown separately, and whether you can claim input credit" },
        { key: "Who the licence is issued to", value: "Your legal entity, matching the invoice" },
        { key: "Support and deployment", value: "Either included on the line, or scoped separately" },
      ],
    },
  },
  {
    type: "NOTICE",
    displayOrder: 60,
    data: {
      tone: "info",
      heading: "Keep the paperwork, not just the key",
      markdown:
        "A product key activates software; it does not show who is licensed. The invoice in your entity's name, the agreement number and the licensing portal are what establish it. They are also what an internal review, a customer's security questionnaire or a publisher's licence check will ask for. Our guide to [preparing for a software licence audit](/blog/preparing-for-a-software-licence-audit) covers what to keep.",
    },
  },
  {
    type: "FAQ",
    displayOrder: 70,
    data: {
      source: "manual",
      heading: "Questions procurement teams ask",
      items: [
        {
          question: "Do we need a supplier, or can we buy directly from the publisher?",
          answer:
            "Some products can be bought directly and some are sold only through authorised channels. A supplier adds a written quotation, a GST invoice in your entity's name and a person who can answer licensing questions. Which route is right depends on the product and on how your organisation buys.",
        },
        {
          question: "How do we know a licence is genuine?",
          answer:
            "By the documents behind it: an invoice in your entity's name, an agreement or enrolment number where one exists, and access to the publisher's portal showing the entitlement against your organisation. A key on its own proves nothing. Our guide to buying genuine Microsoft licences in India explains how to check.",
        },
        {
          question: "Can we claim GST input credit on software?",
          answer:
            "That depends on your own registration and on how the software is used, so confirm it with your accountant. What we can do is show GST separately on the quotation and invoice. Our article on GST input credit on software purchases sets out the general position.",
        },
        {
          question: "We are a government department or public enterprise. Is this the right page?",
          answer:
            "Public purchases follow their own rules and routes. Start with our page on buying software through GeM and other public routes, and our government and PSU page.",
        },
        {
          question: "How quickly will we get a quotation?",
          answer:
            "We reply to every enquiry within one working day, and send a written quotation after that conversation. The more precisely the requirement is stated, the less back-and-forth it takes.",
        },
      ],
    },
  },
  {
    type: "CTA_BANNER",
    displayOrder: 80,
    data: {
      tone: "dark",
      heading: "Tell us what your organisation needs to buy",
      body: "Send the requirement as you would describe it to a colleague: how many people, which devices or servers, and whether it is new or a renewal. We will reply within one working day.",
      primaryCta: { href: "/enquiry", label: "Request a quotation" },
      secondaryCta: { href: "/gem-software-supplier", label: "Buying for a government department" },
      showContactEmail: true,
    },
  },
  {
    type: "LINK_LIST",
    displayOrder: 90,
    data: {
      heading: "Related reading",
      layout: "cards",
      itemAction: "Read",
      items: [
        {
          label: "How to buy genuine Microsoft licences in India",
          href: "/blog/how-to-buy-genuine-microsoft-licences-in-india",
          description: "The legitimate channels, and how to verify what you already hold.",
        },
        {
          label: "GST input credit on software purchases",
          href: "/blog/gst-input-credit-on-software-purchases",
          description: "What to show on the quotation and invoice, and what to ask your accountant.",
        },
        {
          label: "Preparing for a software licence audit",
          href: "/blog/preparing-for-a-software-licence-audit",
          description: "The records that make a review short and uneventful.",
        },
        {
          label: "Government and PSU",
          href: "/industries/government-psu",
          description: "How we work with central and state departments and public enterprises.",
        },
      ],
    },
  },
];

export const enterpriseProcurementDraft: ContentMigration = {
  id: "2026-12-enterprise-procurement-draft",
  describe: "one landing page on enterprise software procurement in India, as a draft for review",

  async apply(prisma) {
    const existing = await prisma.page.findUnique({ where: { slug: SLUG }, select: { id: true } });
    if (existing) return `page ${SLUG} already exists; nothing changed`;

    const page = await prisma.page.create({
      data: {
        slug: SLUG,
        title: "Enterprise Software Procurement in India | TechZoid",
        description:
          "How an organisation buys software licences in India: licence basis, buying model, term, GST invoicing and the records to keep. Written quotation within one working day.",
        keywords: ["enterprise software procurement india", "it software procurement india", "software procurement for business india"],
        status: "DRAFT",
        breadcrumb: [{ href: "/", label: "Home" }, { label: "Enterprise software procurement" }],
        faqTopic: null,
        publishedAt: null,
      },
      select: { id: true },
    });
    await prisma.pageSection.createMany({
      data: SECTIONS.map((section) => ({
        pageId: page.id,
        type: section.type as never,
        displayOrder: section.displayOrder,
        data: section.data as never,
      })),
    });
    return `created draft page ${SLUG}, not published`;
  },
};
