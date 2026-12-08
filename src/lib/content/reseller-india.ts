/**
 * The three "reseller in India" pages: Autodesk, Microsoft 365 and Google Workspace.
 *
 * What is stated here is what the site already says elsewhere: that TechZoid supplies the product, quotes
 * in writing, invoices with GST and tracks renewals. Partner wording is not written here. The page prints the
 * brand's current published designation from the brand record, and "<Brand> reseller" where it holds none.
 */
export type ResellerIndiaPage = {
  slug: string;
  /** The brand record the partner status and product list come from. */
  brand: "autodesk" | "microsoft" | "google-workspace";
  title: string;
  description: string;
  h1: string;
  /** What the quick answer says TechZoid supplies; the partner sentence is added after it. */
  supplies: string;
  /** Product pages to list: every product of the brand, or the category that this page is about. */
  category: string | null;
  productsHeading: string;
  hub: { href: string; label: string };
  delhi: { href: string; label: string } | null;
  guide: { href: string; label: string };
  faqs: Array<{ question: string; answer: string }>;
};

export const RESELLER_INDIA_UPDATED = "2026-12-08";

export const RESELLER_INDIA: Record<string, ResellerIndiaPage> = {
  "autodesk-reseller-india": {
    slug: "autodesk-reseller-india",
    brand: "autodesk",
    title: "Autodesk Reseller in India – AutoCAD, Revit | TechZoid",
    description:
      "Autodesk reseller in India for AutoCAD, Revit, Civil 3D and the AEC Collection. Written quotes, GST invoice, renewals tracked. Delhi NCR and all-India delivery.",
    h1: "Autodesk Reseller in India",
    supplies:
      "TechZoid supplies Autodesk subscriptions for AutoCAD, AutoCAD LT, Revit, Civil 3D, the AEC Collection and the rest of the Autodesk range, with a written quotation, a GST invoice, digital delivery of the licence and renewals tracked for you.",
    category: null,
    productsHeading: "Autodesk products we supply",
    hub: { href: "/autodesk", label: "All Autodesk products and licensing" },
    delhi: { href: "/autodesk-reseller-delhi", label: "Autodesk reseller in Delhi NCR" },
    guide: { href: "/blog/how-to-choose-an-autodesk-reseller-in-india", label: "How to choose an Autodesk reseller in India" },
    faqs: [
      {
        question: "Can you supply Autodesk subscriptions outside Delhi NCR?",
        answer:
          "Yes. We are based in Delhi NCR and deliver across India. Licences are delivered digitally, so a studio in another city receives the same quotation, GST invoice and set-up help as one in Delhi.",
      },
      {
        question: "Do I get a GST invoice with an Autodesk order?",
        answer:
          "Yes. Every order carries a GST invoice that has input credit claimable for a business, whether it is a partnership or a company.",
      },
      {
        question: "Are Autodesk subscriptions tied to a person or a computer?",
        answer:
          "To a named user. Each person signs in with their own Autodesk account, and the subscription follows them if they change computers. When someone leaves, the seat can be reassigned to their replacement.",
      },
      {
        question: "Do you remind us when a renewal is due?",
        answer: "Yes. We keep your renewal dates on file and contact you before they arrive, so that a seat does not lapse in the middle of a project.",
      },
      {
        question: "Can I buy a mix of AutoCAD, AutoCAD LT and Revit?",
        answer:
          "Yes. Offices often run full AutoCAD for the people who model in 3D, LT for those who only produce 2D sheets, and Revit for the BIM team. We quote each product on its own line.",
      },
      {
        question: "How do I get a quote?",
        answer:
          "Send us the products, the number of named users, and whether this is a new purchase or a renewal, through the quote form, by phone or on WhatsApp. We reply in writing with each product listed separately.",
      },
    ],
  },

  "microsoft-365-partner-india": {
    slug: "microsoft-365-partner-india",
    brand: "microsoft",
    title: "Microsoft 365 Partner in India – CSP | TechZoid",
    description:
      "Microsoft 365 partner in India: Business Basic, Standard, Premium, E3 and E5 supplied through CSP billing. Written quotes, GST invoice, renewals. All-India delivery.",
    h1: "Microsoft 365 Partner in India",
    supplies:
      "TechZoid supplies Microsoft 365 plans (Business Basic, Standard and Premium, Apps for business, E3 and E5, and Copilot) through Microsoft's Cloud Solution Provider programme, with a written quotation, a GST invoice, set-up help and renewals tracked for you.",
    category: "microsoft-365-plans",
    productsHeading: "Microsoft 365 plans we supply",
    hub: { href: "/microsoft-365", label: "Microsoft 365 plans and licensing" },
    delhi: { href: "/microsoft-partner-delhi", label: "Microsoft partner in Delhi NCR" },
    guide: { href: "/blog/how-to-choose-a-microsoft-365-partner-in-india", label: "How to choose a Microsoft 365 partner in India" },
    faqs: [
      {
        question: "What is a Microsoft CSP partner?",
        answer:
          "A partner in Microsoft's Cloud Solution Provider programme sells Microsoft cloud subscriptions such as Microsoft 365 to customers directly, bills for them and supports the customer. Our page on [Microsoft CSP](/microsoft-csp) explains how it works.",
      },
      {
        question: "Can you supply Microsoft 365 outside Delhi NCR?",
        answer: "Yes. We deliver across India. The subscription is delivered digitally, so the quotation, GST invoice and set-up help are the same wherever your office is.",
      },
      {
        question: "Is the price on the page what I pay?",
        answer:
          "The prices on our plan pages are the catalogue prices before GST. The quotation states the GST and the total, and the invoice carries the GST with input credit claimable for a business. See [Microsoft 365 plans and prices](/microsoft-365-business-plans-and-pricing).",
      },
      {
        question: "Can I move my existing Microsoft 365 tenant to TechZoid?",
        answer:
          "Yes, in many cases. Moving a subscription to a new partner does not mean moving your mailboxes or files, because they stay in your tenant. Send us your current plan and user count and we will tell you what the move involves.",
      },
      {
        question: "Can I mix different plans in one organisation?",
        answer: "Yes. Microsoft lets an organisation assign different plans to different users, for example Business Standard to office staff and Business Basic to people who only need email and Teams.",
      },
      {
        question: "How do I get a quote?",
        answer:
          "Send us the plans, the number of users and whether this is a new purchase, a renewal or a move from another partner, through the quote form, by phone or on WhatsApp. We reply in writing.",
      },
    ],
  },

  "google-workspace-reseller-india": {
    slug: "google-workspace-reseller-india",
    brand: "google-workspace",
    title: "Google Workspace Reseller in India | TechZoid",
    description:
      "Google Workspace reseller in India: Business Starter, Standard, Plus and Enterprise, quoted on request. GST invoice, mail migration, all-India delivery.",
    h1: "Google Workspace Reseller in India",
    supplies:
      "TechZoid supplies all four Google Workspace plans (Business Starter, Business Standard, Business Plus and Enterprise), quoted on request with a written quotation and a GST invoice, and moves mail to Google Workspace from Microsoft 365, Zoho Mail or other mail.",
    category: null,
    productsHeading: "Google Workspace plans we supply",
    hub: { href: "/google-workspace", label: "Google Workspace plans and comparison" },
    delhi: null,
    guide: { href: "/blog/how-to-choose-a-google-workspace-reseller-in-india", label: "How to choose a Google Workspace reseller in India" },
    faqs: [
      {
        question: "Why are Google Workspace plans quoted on request?",
        answer: "The amount depends on the number of users, the term and the plan, so we quote in writing instead of listing a price. The quotation states the GST position.",
      },
      {
        question: "Can you supply Google Workspace outside Delhi NCR?",
        answer: "Yes. We deliver across India. Everything is done remotely, so the quotation, invoice and set-up help are the same wherever your office is.",
      },
      {
        question: "Can you move our mail to Google Workspace?",
        answer:
          "Yes. We migrate mail to Google Workspace from Microsoft 365, Zoho Mail or other mail, and from Google Workspace to Microsoft 365 or Zoho.",
      },
      {
        question: "Do I get a GST invoice?",
        answer: "Yes. Every order is invoiced with GST, and the input credit is claimable for a business.",
      },
      {
        question: "Which plan should a small team start with?",
        answer: "Business Starter gives each person a custom email address on your own domain with the Google tools, for teams of up to 300 users. The plan pages explain how Standard, Plus and Enterprise differ.",
      },
      {
        question: "How do I get a quote?",
        answer: "Tell us the number of users, your domain and whether you are moving from another mail system, through the quote form, by phone or on WhatsApp. We reply in writing.",
      },
    ],
  },
};

/** The reseller page to link from a brand hub or brand page, by the hub's slug. */
export const RESELLER_PAGE_FOR: Record<string, { href: string; label: string }> = {
  autodesk: { href: "/autodesk-reseller-india", label: "Autodesk Reseller in India" },
  microsoft: { href: "/microsoft-365-partner-india", label: "Microsoft 365 Partner in India" },
  "microsoft-365": { href: "/microsoft-365-partner-india", label: "Microsoft 365 Partner in India" },
  "google-workspace": { href: "/google-workspace-reseller-india", label: "Google Workspace Reseller in India" },
};
