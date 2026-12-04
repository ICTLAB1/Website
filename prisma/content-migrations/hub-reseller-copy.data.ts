export type HubCopy = {
  slug: "microsoft" | "adobe" | "autodesk";
  /** Page title WITHOUT the site name; the layout adds " | TechZoid" when it fits. 48 characters or fewer. */
  title: string;
  /** Meta description, 140 to 154 characters. */
  description: string;
  /** The hero H1, replacing the current one. */
  headline: string;
  /** Heading for the new section. */
  whyHeading: string;
  /** Markdown, 110 to 170 words: GST invoice, genuine licences, renewals, admin support, GeM supply. Own wording per brand. */
  whyMarkdown: string;
  /** Exactly 6 real buyer questions and direct answers (2-4 sentences each). None may repeat a question already on the live page. */
  faqs: Array<{ question: string; answer: string }>;
};

export const HUB_COPY: HubCopy[] = [
  {
    slug: "microsoft",
    title: "Microsoft Reseller in India – Authorised Partner",
    description:
      "Microsoft Solutions Partner in New Delhi. Microsoft 365, Windows Server and SQL Server through CSP or volume licensing, with a GST invoice and renewals.",
    headline: "Authorised Microsoft Reseller in India",
    whyHeading: "Why buy Microsoft from a reseller in India",
    whyMarkdown: `TechZoid Technologies Private Limited is a Microsoft Solutions Partner based in New Delhi. Buying through us means the licence, the invoice and the follow-up sit with one company.

- **GST invoice.** Every order is invoiced by TechZoid Technologies Private Limited with GST, and the input credit is claimable. We raise it against your purchase order.
- **Genuine licences.** Subscriptions are provisioned in your own Microsoft 365 tenant. Perpetual licences come through volume licensing. Nothing is a key from a third party.
- **Renewals.** We handle them, and we raise the question of seat count and edition before the anniversary rather than after it.
- **Admin support.** We help with tenant set-up, assigning and reassigning seats, and reading the admin centre when the bill does not match the headcount.
- **Government buyers.** We are a registered GeM seller, so departments and public bodies can buy through that route.`,
    faqs: [
      {
        question: "Why buy Microsoft 365 from a reseller instead of directly?",
        answer:
          "A reseller invoices you in rupees with GST, accepts a purchase order and looks after the renewal. Under CSP, the partner is also the first line of support for licensing and billing questions. We also compare CSP against volume licensing before quoting, so the programme fits your seat count.",
      },
      {
        question: "We have more than 300 users. Can we still buy Microsoft 365 Business plans?",
        answer:
          "No. The Business plans are capped at 300 seats per tenant. Above that you move to the Enterprise plans such as Microsoft 365 E3, which have no seat ceiling. We can size this for you before you reach the cap.",
      },
      {
        question: "Can we move an existing Microsoft 365 tenant to TechZoid?",
        answer:
          "Usually yes, depending on how the current subscriptions were bought. Your tenant, users and data stay where they are; what changes is who bills you and supports the licences. Send us your current subscriptions and we will confirm the route.",
      },
      {
        question: "Do you handle Microsoft 365 renewals?",
        answer:
          "Yes. We track the renewal date and put the seat count and edition up for review before it arrives. Seats can be added at any time, but reductions only take effect at the anniversary, so the review has to happen early.",
      },
      {
        question: "Can a government department buy Microsoft licences from you?",
        answer:
          "Yes. TechZoid is a registered GeM seller, so departments and public bodies can buy through GeM. Where a purchase falls outside GeM, we can also supply against a purchase order with a GST invoice.",
      },
      {
        question: "Will we get a GST invoice with claimable input credit?",
        answer:
          "Yes. Invoices are issued by TechZoid Technologies Private Limited with GST shown separately, so an eligible business can claim the input credit. The licence documentation is sent with it.",
      },
    ],
  },
  {
    slug: "adobe",
    title: "Adobe Reseller in India – Authorised Partner",
    description:
      "Adobe Certified Reseller in New Delhi. Creative Cloud and Acrobat for Teams with a GST invoice, reassignable seats, renewals and admin console support.",
    headline: "Authorised Adobe Reseller in India",
    whyHeading: "Why buy Adobe from a reseller in India",
    whyMarkdown: `TechZoid is an Adobe Certified Reseller in New Delhi. Adobe's business subscriptions are assigned to named people, so who manages the seat matters as much as the price.

- **GST invoice.** Orders are invoiced by TechZoid Technologies Private Limited with GST, with claimable input credit, against your purchase order.
- **Genuine licences.** Seats are delivered digitally into your own Adobe admin console, under a contract held by your organisation.
- **Renewals.** We handle them. Putting every seat on one renewal date keeps a mixed team of All Apps, Single App and Acrobat seats easy to review.
- **Admin support.** We help with activation and with moving a seat to a new starter when someone leaves, which is where individual subscriptions usually fail.
- **Government buyers.** We are a registered GeM seller, so departments can buy Adobe through GeM.`,
    faqs: [
      {
        question: "Do you supply Adobe Creative Cloud with a GST invoice?",
        answer:
          "Yes. Every order is invoiced by TechZoid Technologies Private Limited with GST, and the input credit is claimable. Prices on the site are indicative and exclude GST until a written quotation confirms them.",
      },
      {
        question: "How do we move a seat to a new employee?",
        answer:
          "Adobe business seats are assigned to named users in the admin console. The administrator removes the leaver and assigns the seat to the new person, and our team can do this with you the first time. That reassignment is the main reason organisations move off individual subscriptions.",
      },
      {
        question: "Can we buy Acrobat Pro without Creative Cloud?",
        answer:
          "Yes. Acrobat Pro for Teams is sold on its own for people who need PDF editing, e-signature and redaction but no creative applications. It can sit on the same team agreement and renewal date as Creative Cloud seats.",
      },
      {
        question: "Who handles the renewal, TechZoid or Adobe?",
        answer:
          "TechZoid handles it. We raise the renewal ahead of the date and ask whether the application mix still fits, because the applications stop opening at the end of the term if nothing is renewed.",
      },
      {
        question: "Can a government department or university buy Adobe from you through GeM?",
        answer:
          "Government departments can, because TechZoid is a registered GeM seller. For other public bodies and institutions, send us your requirement and we will tell you which route and licence type applies.",
      },
      {
        question: "Why does it matter which organisation holds the Adobe contract?",
        answer:
          "The contract holder controls the admin console, the seat assignments and the renewal. When the contract sits with your organisation, a seat can be reassigned when someone leaves. When it sits with an individual's account, the seat leaves with them.",
      },
    ],
  },
  {
    slug: "autodesk",
    title: "Autodesk Reseller in India – Authorised Partner",
    description:
      "Autodesk reseller in New Delhi for AutoCAD, Revit and the AEC Collection. GST invoice, named-user seat help, renewals and GeM supply for government.",
    headline: "Authorised Autodesk Reseller in India",
    whyHeading: "Why buy Autodesk from a reseller in India",
    whyMarkdown: `TechZoid is an Autodesk reseller in New Delhi. Since the move to named-user subscriptions, most of the cost of getting Autodesk wrong comes from seat allocation, not from the unit price.

- **GST invoice.** Orders are invoiced by TechZoid Technologies Private Limited with GST and claimable input credit, against your purchase order.
- **Genuine licences.** Subscriptions are delivered digitally and assigned to your users through your own Autodesk account.
- **Renewals.** We handle them, and we use the date to check whether a collection, a different term or fewer seats would suit you better.
- **Admin support.** We help with activation and with reassigning a subscription when someone leaves or changes role.
- **Government buyers.** We are a registered GeM seller, so departments and public bodies can buy through GeM.`,
    faqs: [
      {
        question: "Can we buy Autodesk software against a purchase order with a GST invoice?",
        answer:
          "Yes. We accept a purchase order and invoice you from TechZoid Technologies Private Limited with GST, so an eligible business can claim the input credit. The subscription is delivered digitally.",
      },
      {
        question: "What is Autodesk Flex, and does it suit us?",
        answer:
          "Flex is Autodesk's pay-as-you-go option. You buy tokens in advance and spend them on the days people use the software, instead of paying for a full seat all year. It tends to suit occasional users; a named-user subscription is usually cheaper for someone who works in the product every day.",
      },
      {
        question: "Do you handle Autodesk renewals?",
        answer:
          "Yes. We handle the renewal and raise it with enough notice to review it. That is the point to compare a collection, a different term and the number of seats actually in use.",
      },
      {
        question: "Can a government department buy Autodesk from you?",
        answer:
          "Yes. TechZoid is a registered GeM seller, so departments and public bodies can buy through GeM. We can also supply against a purchase order where GeM is not the route.",
      },
      {
        question: "Who sets up users and seats after we buy?",
        answer:
          "Your administrator assigns each subscription to a named user in the Autodesk account portal. We help with the first activation, and with reassigning seats when people join, leave or change role.",
      },
      {
        question: "What do we need to send you to get an Autodesk quotation?",
        answer:
          "The products you use, how many named users need each one, whether you want a one-year or longer term, and the email address of your administrator. If you already hold subscriptions, a list of them lets us check for seats nobody uses.",
      },
    ],
  },
];
