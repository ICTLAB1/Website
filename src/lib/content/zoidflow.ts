/** Copy for the ZoidFlow CRM page (/crm). Prices and plan contents were supplied by the product owner. */

export const ZOIDFLOW_TRIAL_URL = "https://app.zoidflow.com/?start=trial";
export const ZOIDFLOW_APP_URL = "https://app.zoidflow.com";

export const ZOIDFLOW_TITLE = "ZoidFlow CRM: GST-Ready Sales CRM & Billing | TechZoid";
export const ZOIDFLOW_DESCRIPTION =
  "ZoidFlow CRM for Indian businesses: sales automation, GST invoice and quotation software, WhatsApp, orders, renewals and reports. 14-day free trial.";

export const ZOIDFLOW_FEATURES = [
  { title: "CRM and customers", body: "One record per company with contacts, GSTIN, addresses, notes and full history." },
  { title: "Sales automation", body: "Pipeline stages, tasks and automatic follow-ups so no enquiry goes quiet." },
  { title: "Quotations and invoices", body: "Branded GST quotations, proformas and tax invoices, emailed from the CRM." },
  { title: "Orders and dispatch", body: "Turn an accepted quotation into a sales order and track dispatch and delivery." },
  { title: "Subscriptions and renewals", body: "Track AMCs, licences and subscriptions with renewal reminders." },
  { title: "Payment tracker", body: "See which bills are on credit or overdue, and send payment reminders." },
  { title: "Reports and insights", body: "Sales, pipeline, collections and team-performance reports." },
  { title: "Team and roles", body: "Add users as Admin, Manager or Sales, each seeing what their role allows." },
  { title: "Multi-company", body: "Run more than one business, with separate GSTIN, documents and numbering." },
];

export const ZOIDFLOW_COLUMNS = [
  {
    heading: "In every plan (Starter and up)",
    items: [
      "Customers and contacts",
      "Sales pipeline",
      "Quotations and proformas (branded GST PDFs)",
      "Tax invoices and receivables",
      "Tasks and activity",
      "Product catalogue (HSN/SAC, GST)",
      "Team and roles",
      "Email from your own mailbox (Microsoft 365, Gmail or Zoho)",
      "Document scan",
      "Help and support tickets",
    ],
  },
  {
    heading: "Growth adds",
    items: [
      "Mail inbox",
      "WhatsApp Business: send quotations and invoices, reminders",
      "Automatic follow-ups",
      "Subscriptions and renewals",
      "Sales orders and dispatch",
      "Purchase orders",
      "Payment Tracker",
      "Customer portal",
      "Reports",
    ],
  },
  {
    heading: "Enterprise adds (everything)",
    items: [
      "Price book and approvals",
      "Prospecting and campaigns",
      "Lead capture and integrations (website forms, IndiaMART, webhooks)",
      "AI assistant",
      "Sales incentives",
      "Multiple companies",
    ],
  },
];

export const ZOIDFLOW_WHY = [
  "GST-ready documents",
  "Your own branding on PDFs and email",
  "Secure and private for each business",
  "Free product updates",
  "Made in India",
];

export const ZOIDFLOW_FAQS = [
  {
    question: "What is ZoidFlow?",
    answer:
      "ZoidFlow is an all-in-one business CRM from TechZoid Technologies, made in India. It brings customers, the sales pipeline, GST quotations and invoices, orders, renewals, payments and reports into one place, for any industry.",
  },
  {
    question: "Is there a free trial of ZoidFlow?",
    answer: "Yes. The 14-day free trial has all features enabled for up to 3 users. Start it at app.zoidflow.com.",
  },
  {
    question: "Do I need a credit card to start the trial?",
    answer: "No. The free trial needs no credit card.",
  },
  {
    question: "Can I use my own email and WhatsApp?",
    answer:
      "Yes. Every plan sends email from your own mailbox (Microsoft 365, Gmail or Zoho). The Growth and Enterprise plans add WhatsApp Business, so you can send quotations and invoices and reminders from the CRM.",
  },
  {
    question: "Is my data secure?",
    answer: "Each business's data is kept private to that business. Ask us for details before you decide, and read the Terms and Privacy pages linked below.",
  },
  {
    question: "Can I cancel?",
    answer: "Yes, the Terms and Refund pages linked at the bottom of this page set out how cancellation and refunds work. You can also ask us before you buy.",
  },
  {
    question: "Does ZoidFlow support multiple companies?",
    answer: "Yes, on the Enterprise plan. You can run more than one business from one CRM, each with its own GSTIN, separate documents and separate numbering.",
  },
  {
    question: "Is GST billing included?",
    answer:
      "Yes. Quotations, proformas and tax invoices are made as branded GST PDFs, and the product catalogue holds HSN or SAC codes and GST rates. Plan prices on this page exclude GST.",
  },
];

/** ZoidFlow plans. Prices are per user per month, excluding GST, as supplied by the product owner. */
export const ZOIDFLOW_PLANS = [
  {
    name: "Starter",
    tag: "A small team getting organised",
    yearly: 499,
    threeYear: 424,
    minUsers: 1,
    discount: "15%",
    support: "Email support",
    pitch: "The essentials: customers, pipeline, quotations, invoices and tasks.",
    popular: false,
  },
  {
    name: "Growth",
    tag: "Growing sales teams that need automation",
    yearly: 999,
    threeYear: 799,
    minUsers: 3,
    discount: "20%",
    support: "Priority email support",
    pitch: "WhatsApp, auto follow-ups, renewals, orders, payment collection and reports.",
    popular: true,
  },
  {
    name: "Enterprise",
    tag: "Full sales and operations engine, any size",
    yearly: 1499,
    threeYear: 1124,
    minUsers: 5,
    discount: "25%",
    support: "Priority support with a named contact, plus onboarding and data-import help",
    pitch: "Everything: campaigns, lead capture, price book, AI assistant, incentives and multi-company.",
    popular: false,
  },
] as const;
