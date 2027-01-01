import type { Faq } from "./guides";

/**
 * The "price in India" pages: one product (or one family of plans) per page, with every price read from
 * the catalogue when the page renders.
 *
 * Nothing here states a price. The tables show each licence option the catalogue holds, excluding GST and
 * with the GST added; a product the catalogue has no price for shows "Get today's price". The one live
 * figure the copy can use is `{{from}}`, which the page replaces with the lowest priced public option of the
 * first product, so an answer cannot go on quoting last quarter's figure. What is written here is the
 * grouping, the guidance and the questions, each taken from the product's own catalogue entry or from what the
 * site already states elsewhere. No discount, customer count or review is claimed.
 */
export type PricePage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  breadcrumb: string;
  intro: string;
  /** The products whose options the page tables, in order. */
  products: string[];
  /** Said after a "from" price, where the catalogue's option name does not already say it, e.g. "per user". */
  unit?: string;
  /** Microsoft pages carry the price-change banner the other Microsoft pages carry. */
  microsoftNotice?: boolean;
  sections: Array<{ heading: string; paragraphs: string[] }>;
  faqs: Faq[];
  related: Array<{ href: string; label: string }>;
};

export const PRICE_PAGES_UPDATED = "2027-01-01";

export const PRICE_PAGES: Record<string, PricePage> = {
  "coreldraw-price-in-india": {
    slug: "coreldraw-price-in-india",
    title: "CorelDRAW Price in India | TechZoid",
    description:
      "CorelDRAW Graphics Suite price in India: perpetual licence, 1-year subscription and 5-seat volume licence, excluding and including 18% GST. GST invoice supplied.",
    h1: "CorelDRAW price in India",
    breadcrumb: "CorelDRAW price in India",
    intro:
      "TechZoid supplies CorelDRAW Graphics Suite as a perpetual licence, an annual subscription and, from five seats, a volume licence. The table below is read from our catalogue: the price excluding GST, with the figure including 18% GST beside it. A written quotation fixes the price, and every order comes with a GST invoice.",
    products: ["coreldraw-graphics-suite"],
    sections: [
      {
        heading: "Perpetual licence or subscription",
        paragraphs: [
          "The perpetual licence is paid for once, for a single user. It receives maintenance fixes but no new features. The annual subscription includes feature updates. Volume licensing is available from five seats and includes deployment tooling.",
          "CorelDRAW is one of the few mainstream creative products still offered as a genuine perpetual licence, which matters where the budget is capital rather than operating.",
        ],
      },
      {
        heading: "Who it suits",
        paragraphs: [
          "CorelDRAW keeps a strong position in print, signage, screen printing and apparel decoration, where existing artwork libraries and operator familiarity carry real switching cost.",
        ],
      },
      {
        heading: "How you get it",
        paragraphs: [
          "The delivery timeline is confirmed on your quotation. Perpetual licences are delivered electronically with the publisher's entitlement record and download links. Our support includes licence assignment assistance and renewal reminders; deployment, migration and managed support are separate engagements.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the CorelDRAW price in India?",
        answer:
          "{{from}}. The perpetual licence, the 1-year subscription and the 5-seat volume licence are priced separately: the table on this page lists each, excluding GST, with the figure including 18% GST beside it. The price is indicative and a written quotation fixes it.",
      },
      {
        question: "Is CorelDRAW a one-time purchase?",
        answer:
          "It can be. The perpetual licence is bought once for a single user, and it receives maintenance fixes but no new features. The annual subscription is the option that includes feature updates.",
      },
      {
        question: "Does the CorelDRAW price include GST?",
        answer:
          "No. The prices on this page are excluding GST, and the figure including 18% GST is shown beside each. Every order is invoiced with GST, which GST-registered buyers can usually claim as input credit.",
      },
      {
        question: "Can I buy CorelDRAW for a team?",
        answer:
          "Yes. Volume licensing is available from five seats and includes deployment tooling. Send us the number of seats and we reply with a written quotation.",
      },
      {
        question: "How is CorelDRAW delivered?",
        answer:
          "Electronically. A perpetual licence comes with the publisher's entitlement record and download links, and the delivery timeline is confirmed on your quotation.",
      },
    ],
    related: [
      { href: "/products/coreldraw-graphics-suite", label: "CorelDRAW Graphics Suite: full details and options" },
      { href: "/brands/corel", label: "Corel software from TechZoid" },
      { href: "/products/corel-paintshop-pro", label: "Corel PaintShop Pro" },
      { href: "/price-list", label: "Software price list" },
    ],
  },

  "microsoft-365-business-basic-price-in-india": {
    slug: "microsoft-365-business-basic-price-in-india",
    title: "Microsoft 365 Business Basic Price in India | TechZoid",
    description:
      "Microsoft 365 Business Basic price in India per user, excluding and including 18% GST: business email, Teams, OneDrive and SharePoint. GST invoice supplied.",
    h1: "Microsoft 365 Business Basic price in India",
    breadcrumb: "Microsoft 365 Business Basic price",
    microsoftNotice: true,
    unit: "per user",
    intro:
      "Microsoft 365 Business Basic gives a team business email on its own domain, Teams, OneDrive and SharePoint, with the web and mobile versions of the Office apps. TechZoid supplies it through the Cloud Solution Provider programme. The prices below are per user, read from our catalogue, excluding GST with the figure including 18% GST beside it. A written quotation fixes the price.",
    products: ["microsoft-365-business-basic"],
    sections: [
      {
        heading: "What Business Basic does not include",
        paragraphs: [
          "Business Basic has no installed desktop Office applications. That limitation is felt quickly for people who live in Excel, and rarely for frontline and field staff. Business Standard adds the installed desktop apps, and Business Premium adds device management and security.",
        ],
      },
      {
        heading: "Seats and billing",
        paragraphs: [
          "Seat counts can be increased at any point in the term. Reductions take effect at the annual renewal date. Monthly-commitment pricing is higher per seat than annual commitment, so the table lists both.",
          "Subscriptions are provisioned into your tenant once your purchase order is confirmed. Licence assignment and admin console access are handled with your IT team, and the delivery timeline is confirmed on your quotation.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the Microsoft 365 Business Basic price in India?",
        answer:
          "{{from}}. Annual-commitment and monthly-commitment pricing differ: the table on this page lists both, per user, excluding GST, with the figure including 18% GST beside it. The price is indicative and a written quotation fixes it.",
      },
      {
        question: "Does Business Basic include the Office desktop apps?",
        answer:
          "No. It includes the web and mobile versions of the Office applications. Business Standard adds the installed desktop apps.",
      },
      {
        question: "Is the monthly price the same as the annual one?",
        answer:
          "No. Monthly-commitment pricing is higher per seat than annual commitment. Both are in the table on this page.",
      },
      {
        question: "Can I add users during the year?",
        answer:
          "Yes. Seat counts can be increased at any point in the term. Reductions take effect at the annual renewal date.",
      },
      {
        question: "Will I get a GST invoice?",
        answer:
          "Yes. Every order is invoiced with GST, which GST-registered buyers can usually claim as input credit.",
      },
    ],
    related: [
      { href: "/products/microsoft-365-business-basic", label: "Microsoft 365 Business Basic: full details" },
      { href: "/microsoft-365-business-plans-and-pricing", label: "Compare Microsoft 365 Business plans" },
      { href: "/microsoft-365-price-list", label: "Microsoft 365 price list" },
      { href: "/blog/microsoft-365-business-basic-vs-standard-vs-premium", label: "Basic vs Standard vs Premium, explained" },
      { href: "/services/email-migration", label: "Email migration service" },
    ],
  },

  "google-workspace-price-in-india": {
    slug: "google-workspace-price-in-india",
    title: "Google Workspace Price in India | TechZoid",
    description:
      "Google Workspace price in India: Business Starter, Standard, Plus and Enterprise compared, quoted in writing with a GST invoice, and our email migration service.",
    h1: "Google Workspace price in India",
    breadcrumb: "Google Workspace price in India",
    intro:
      "TechZoid is a Google Workspace partner and supplies Business Starter, Standard, Plus and Enterprise. Google Workspace is bought by written quotation: the price depends on the plan, the number of users and the term, and the purchase comes with a GST invoice. The plans below are read from our catalogue, and a price appears beside a plan here as soon as the catalogue holds one.",
    products: [
      "google-workspace-business-starter",
      "google-workspace-business-standard",
      "google-workspace-business-plus",
      "google-workspace-enterprise",
    ],
    sections: [
      {
        heading: "How to get a price",
        paragraphs: [
          "Send us the number of users, your domain name, the plan you are considering and whether you are moving from another mail system. We reply with a written quotation that states the GST position.",
        ],
      },
      {
        heading: "Moving to Google Workspace",
        paragraphs: [
          "Migration is part of the conversation from the start. We plan the move of mail, calendar and contacts, the change of your domain's mail records and the Drive sharing structure, which does not map one-to-one to SharePoint permissions if you are coming from Microsoft 365.",
          "Our email migration service handles the move between Exchange Online, Google Workspace, Zoho Mail and others, including the cutover and the clean-up afterwards. Tell us how many mailboxes you have and where they are hosted now.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the Google Workspace price in India?",
        answer:
          "Google Workspace is quoted in writing. The price depends on the plan (Business Starter, Standard, Plus or Enterprise), the number of users and the term. Send us your user count and domain and we reply with a written quotation that states the GST position.",
      },
      {
        question: "Which Google Workspace plan should a small business choose?",
        answer:
          "The plans differ mainly in storage, meeting size and management. Business Starter has 30 GB of pooled storage per user and Meet for up to 100 participants. Business Standard has 2 TB and recordings saved to Drive. Business Plus has 5 TB, Meet for up to 500 participants and advanced endpoint management. Enterprise has no user limit and adds data loss prevention and enterprise data regions. Business plans are for up to 300 users.",
      },
      {
        question: "Will I get a GST invoice?",
        answer: "Yes. The purchase comes with a GST invoice, and the written quotation states the GST position.",
      },
      {
        question: "Can you move our email to Google Workspace?",
        answer:
          "Yes. Our email migration service moves mail, calendar and contacts, changes your domain's mail records and plans the Drive sharing structure. Tell us how many mailboxes you have and where they are hosted today.",
      },
    ],
    related: [
      { href: "/google-workspace", label: "Google Workspace plans and comparison" },
      { href: "/google-workspace-reseller-india", label: "Google Workspace reseller in India" },
      { href: "/services/email-migration", label: "Email migration service" },
      { href: "/blog/microsoft-365-versus-google-workspace-for-indian-smes", label: "Microsoft 365 or Google Workspace" },
    ],
  },

  "zoho-crm-price-in-india": {
    slug: "zoho-crm-price-in-india",
    title: "Zoho CRM Price in India from a Zoho Partner | TechZoid",
    description:
      "Zoho CRM price in India per user: Standard, Professional and Enterprise editions, excluding and including 18% GST. Buy from TechZoid, a Zoho partner, with a GST invoice.",
    h1: "Zoho CRM price and partner in India",
    breadcrumb: "Zoho CRM price in India",
    intro:
      "TechZoid is a Zoho partner and supplies Zoho CRM in India with a GST invoice. Zoho CRM is licensed per user, and the three editions are priced separately. The table below is read from our catalogue, per user, excluding GST with the figure including 18% GST beside it. A written quotation fixes the price.",
    products: ["zoho-crm"],
    unit: "per user",
    sections: [
      {
        heading: "Which edition to choose",
        paragraphs: [
          "Edition choice matters more than most buyers expect. Standard covers basic pipeline management. Professional adds inventory and process automation. Enterprise adds the customisation depth and territory management that larger sales organisations need.",
          "Zoho CRM's practical strength for mid-sized organisations is customisation without a developer: custom modules, fields and workflow rules are configured through the interface, so a process change does not require a consulting engagement.",
        ],
      },
      {
        heading: "Billing, users and upgrades",
        paragraphs: [
          "Zoho CRM is licensed per user with monthly or annual billing, and annual billing is materially cheaper per user. Users can be added mid-term with prorated billing, and reductions apply at renewal. Edition upgrades take effect immediately with a prorated adjustment.",
        ],
      },
      {
        heading: "Setting it up",
        paragraphs: [
          "Data migration from an existing CRM and workflow configuration are available as a separate implementation engagement. The delivery timeline is confirmed on your quotation.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the Zoho CRM price in India?",
        answer:
          "{{from}}. Standard, Professional and Enterprise are priced per user and listed separately in the table on this page, excluding GST, with the figure including 18% GST beside each. The price is indicative and a written quotation fixes it.",
      },
      {
        question: "Is TechZoid a Zoho partner?",
        answer: "Yes. TechZoid is a Zoho partner and supplies Zoho CRM in India with a GST invoice.",
      },
      {
        question: "Is Zoho CRM billed monthly or annually?",
        answer:
          "Either. Annual billing is materially cheaper per user. The table on this page shows the annual, per-user price of each edition.",
      },
      {
        question: "Can we move our data from another CRM?",
        answer:
          "Yes. Data migration from an existing CRM and workflow configuration are available as a separate implementation engagement. Tell us what you use today.",
      },
      {
        question: "Can we change edition later?",
        answer: "Yes. Edition upgrades take effect immediately with a prorated adjustment.",
      },
    ],
    related: [
      { href: "/products/zoho-crm", label: "Zoho CRM: full details and options" },
      { href: "/brands/zoho", label: "Zoho products from TechZoid" },
      { href: "/zoho", label: "Zoho for business" },
      { href: "/blog/zoho-pricing-in-india-how-it-works", label: "How Zoho pricing works in India" },
    ],
  },
};
