/**
 * Six buyer questions for each page that carries them: moving a licence, the GST invoice, delivery,
 * renewal, cancellation and how many devices. The answers were checked against the publisher's own
 * terms (Microsoft Learn and Microsoft's Services Agreement, Adobe's subscription terms and help,
 * Autodesk's terms and help) and against TechZoid's own /terms and /refund-policy on 7 December 2026;
 * the sources are listed in docs/seo/prompt-18-changes.md.
 *
 * Nothing here quotes a price. Where a rule depends on how a subscription was bought, the answer says
 * so rather than guessing, and points to the quotation, which is where the binding terms are stated.
 */

export type BuyerFaq = { topic: "transfer" | "gst" | "delivery" | "renewal" | "cancellation" | "devices"; question: string; answer: string };

const GST_ANSWER =
  "Yes. TechZoid supplies every order with a GST invoice at 18% GST, and the price on the page is shown excluding GST. Input tax credit depends on the GSTIN and registered legal name on the invoice matching your records, so give us those details accurately when you order.";

const DELIVERY_TIMING = "Delivery timeline confirmed on your quotation.";

const ADOBE_RENEWAL =
  "Adobe business plans run on an annual term and, under Adobe's subscription terms, renew automatically on the annual renewal date until cancelled. For licences bought through Adobe's VIP Marketplace, Adobe's help says renewal is on by default on the anniversary date and has to be switched off through the reseller before that date, because unassigning users in the Admin Console does not stop it. TechZoid sends renewal reminders, and under its refund policy you stop a renewal by telling TechZoid at least fifteen days before the renewal date.";

const ADOBE_CANCELLATION =
  "Adobe's subscription terms say a cancellation within 14 days of the initial order is refunded in full. After that, a prepaid annual plan is not refunded and runs to the end of its term, and an annual plan billed monthly carries an early-termination charge of 50% of the remaining contract obligation. TechZoid's refund policy is consistent: cancellation before provisioning is generally free, a refund inside the publisher's window is passed through in full (the window is stated on your quotation), and outside it the subscription runs to the end of its term.";

const adobeTransfer = (name: string): BuyerFaq => ({
  topic: "transfer",
  question: `Can we move a ${name} seat to another employee if someone leaves?`,
  answer: `Yes. ${name} is licensed to a named user, and an administrator can reassign the seat in the Adobe Admin Console: remove the product from the departing person, then assign it to the new person by email address. Reassignment does not need a new purchase, but a seat is for one person at a time and should not be shared.`,
});

const adobeDelivery = (name: string): BuyerFaq => ({
  topic: "delivery",
  question: `How soon after ordering can our team start using ${name}?`,
  answer: `${DELIVERY_TIMING} Once the subscription is provisioned, you assign seats in the Adobe Admin Console, and each user signs in with their Adobe ID or Enterprise ID (depending on whether your email domain is claimed) and installs the app from Creative Cloud. Adobe may email users when they are assigned a product, so ask them to check their inbox and spam folder.`,
});

const adobeFaqs = (name: string, devices: string): BuyerFaq[] => [
  adobeTransfer(name),
  { topic: "gst", question: `Do we get a GST invoice for ${name}, and can we claim input credit?`, answer: GST_ANSWER },
  adobeDelivery(name),
  { topic: "renewal", question: `What happens when our ${name} term ends? Does it renew automatically?`, answer: ADOBE_RENEWAL },
  { topic: "cancellation", question: `Can we cancel ${name} mid-term and get a refund?`, answer: ADOBE_CANCELLATION },
  { topic: "devices", question: `On how many computers can one user install and sign in to ${name}?`, answer: devices },
];

const ADOBE_DEVICES_CC =
  "Adobe lets a user install Creative Cloud apps on more than one computer but activate (sign in on) them on two computers at a time. If a third computer is signed in, the user is asked to sign out of one of the others, which can also be done remotely from the Adobe account's activated devices page. The seat belongs to one named user, so a shared workstation still needs one seat per person.";

const m365BusinessFaqs = (name: string): BuyerFaq[] => [
  {
    topic: "transfer",
    question: `If an employee leaves, can we move their ${name} licence to the new joiner?`,
    answer:
      "Yes. A Microsoft 365 licence belongs to one person: the admin unassigns it from the leaving user (or deletes that user account) in the Microsoft 365 admin center and assigns it to someone else in the same organisation. A licence cannot be moved to a different organisation's tenant. TechZoid can help with assigning and reassigning seats if you prefer not to do it yourself.",
  },
  { topic: "gst", question: `Will we get a GST invoice for ${name} so we can claim input credit?`, answer: GST_ANSWER },
  {
    topic: "delivery",
    question: `After we place the order, how long before our team can start using ${name}?`,
    answer: `${DELIVERY_TIMING} Once the subscription is provisioned, your admin (or we, if you ask) assigns a licence to each user in the Microsoft 365 admin center and users can sign in. Email on your own domain also needs the domain added and verified and the DNS records set, which can take longer than the licence itself.`,
  },
  {
    topic: "renewal",
    question: `What happens when the ${name} term ends? Does it renew on its own?`,
    answer:
      "For subscriptions bought through a Microsoft Cloud Solution Provider, Microsoft's default is that the subscription renews automatically at the end of its term, and auto-renew can be switched off before then. Term length and billing frequency are set at purchase and can be changed for the next term where Microsoft allows it; a monthly term is priced differently from an annual one. TechZoid's refund policy asks you to tell us at least fifteen days before the renewal date if you want renewal stopped.",
  },
  {
    topic: "cancellation",
    question: `Can we cancel ${name} and get our money back?`,
    answer:
      "Microsoft's rule for new-commerce subscriptions bought through a partner is a seven-day window from purchase or renewal, with a prorated refund; after that the full term is payable even if licences are unused. TechZoid's own policy: you can cancel free of charge before we provision, the window that applies after that is stated on your quotation, and a refund inside Microsoft's window is passed through in full. Outside the window the subscription runs to the end of its term, so ask us to switch off renewal rather than expecting a mid-term refund.",
  },
  {
    topic: "devices",
    question: "How many devices can each user install Microsoft 365 on?",
    answer:
      "It depends on the plan. Business Basic includes the web and mobile versions of the Office apps, plus Teams and email, but not the installed desktop apps. Business Standard and Business Premium let each user install the desktop apps on up to five PCs or Macs, five tablets and five phones.",
  },
];

export const BUYER_FAQS: Record<string, BuyerFaq[]> = {
  "/products/microsoft-365-business-basic": m365BusinessFaqs("Microsoft 365 Business Basic"),
  "/blog/what-is-microsoft-365-plans-apps-price-india": m365BusinessFaqs("a Microsoft 365 Business plan"),

  "/products/microsoft-365-personal": [
    {
      topic: "transfer",
      question: "Can I give my Microsoft 365 Personal subscription to someone else or share it with my family?",
      answer:
        "No. Microsoft 365 Personal is for one person, signed in with their own Microsoft account, and it is not meant to be shared with a household or a business. If several people need to share, the Microsoft 365 Family plan is the right product. Microsoft sets the exact rules for moving a consumer subscription between accounts, so ask us before buying if you plan to hand it on.",
    },
    {
      topic: "gst",
      question: "Does TechZoid give a GST invoice for Microsoft 365 Personal?",
      answer:
        "Yes. TechZoid supplies it with a GST invoice at 18% GST. For input credit, the GSTIN and registered legal name on the invoice must match your records, and a personal-use plan may not suit a business claim, so confirm the intended user before ordering.",
    },
    {
      topic: "delivery",
      question: "How soon can I start using Microsoft 365 Personal after ordering?",
      answer:
        "Delivery timeline confirmed on your quotation. The subscription is attached to a Microsoft account rather than to a computer, so after it is supplied you sign in to the apps with that account and they activate.",
    },
    {
      topic: "renewal",
      question: "Does Microsoft 365 Personal renew automatically, and what if I let it lapse?",
      answer:
        "Consumer subscriptions can be set to recurring billing, and Microsoft's Services Agreement says you must cancel before the next billing date to avoid being charged for the next period. If a subscription lapses, Microsoft says the apps go into reduced functionality mode: you can open and read documents but not create, edit or save changes until you renew. Whether yours is billed monthly or yearly depends on how it is supplied, which we confirm on the quotation.",
    },
    {
      topic: "cancellation",
      question: "Can I cancel Microsoft 365 Personal and get a refund?",
      answer:
        "Microsoft's Services Agreement says purchases are final and non-refundable unless the law or the terms of the particular offer say otherwise, and cancelling stops future charges while access runs to the end of the current period. TechZoid's policy: you can cancel before we provision, and the window that applies to a subscription is stated on your quotation; once a key or entitlement has been issued it generally cannot be returned. Check the quotation before paying if refundability matters to you.",
    },
    {
      topic: "devices",
      question: "How many devices can I use Microsoft 365 Personal on?",
      answer:
        "Microsoft 365 Personal covers one person, who can install the apps on their PCs, Macs, phones and tablets and stay signed in on up to five devices at the same time, always with their own Microsoft account. Microsoft's current plan page has the latest wording, since consumer plan details change.",
    },
  ],

  "/products/windows-11-pro-upgrade": [
    {
      topic: "transfer",
      question: "Can we move a Windows 11 Pro licence to another PC or a new employee's machine?",
      answer:
        "Whether a Windows licence can move depends on its type (full retail, upgrade, OEM pre-installed or volume), and the rule is set in the Microsoft Software License Terms that come with it. As a general rule a licence is for one device at a time, and a licence that came pre-installed with a PC is tied to that PC. We cannot give a blanket yes, so TechZoid states any transfer restriction on the quotation before you order.",
    },
    {
      topic: "gst",
      question: "Do we get a GST invoice for Windows 11 Pro licences?",
      answer:
        "Yes. TechZoid supplies Windows 11 Pro with a GST invoice at 18% GST, and the price on the page is shown per device excluding GST. Make sure the GSTIN and legal name on your order match your registration so input credit is not denied.",
    },
    {
      topic: "delivery",
      question: "How long after ordering can we upgrade our PCs from Windows 11 Home to Pro?",
      answer: `${DELIVERY_TIMING} Perpetual licences are delivered electronically with the entitlement record and download links. Moving a device from Home to Pro then needs a valid Windows 11 Pro product key or digital licence, and TechZoid helps with activation. The Upgrade licence needs an existing genuine, qualifying Windows licence on the device.`,
    },
    {
      topic: "renewal",
      question: "Does Windows 11 Pro need to be renewed every year?",
      answer:
        "No. Windows 11 Pro bought this way is a perpetual, per-device licence, not a subscription, so there is no renewal fee and nothing expires. Renewal dates and reminders apply to subscription products such as Microsoft 365, not to this licence.",
    },
    {
      topic: "cancellation",
      question: "Can we cancel a Windows 11 Pro order or return the licence for a refund?",
      answer:
        "TechZoid's policy: you can cancel before we provision, and approved refunds go to the original payment account; once a key is issued or the download is made available, the licence cannot be returned, although a key that does not work is treated as a fulfilment problem and replaced. Microsoft's own partner programme has a self-serve cancellation window of 30 calendar days for perpetual software bought through a Cloud Solution Provider, but TechZoid's policy is what applies to your order, so confirm on the quotation.",
    },
    {
      topic: "devices",
      question: "Can one Windows 11 Pro licence be installed on several computers?",
      answer:
        "No. The licence is per device, and the price on the page is per device, so each PC needs its own licence. An Upgrade licence also needs a genuine qualifying Windows licence already on that PC; a PC with no Windows needs the Full licence.",
    },
  ],

  "/products/adobe-creative-cloud-all-apps-teams": adobeFaqs("Creative Cloud All Apps for Teams", ADOBE_DEVICES_CC),
  "/products/adobe-acrobat-pro-teams": adobeFaqs(
    "Acrobat Pro for Teams",
    "Adobe's activation guidance for Creative Cloud apps allows a named user to be signed in on two computers at a time, and a third sign-in prompts them to sign out of another; Acrobat Pro on a Teams plan is also tied to the named user. We found no separate Acrobat-specific device statement in Adobe's help, so confirm on your quotation if you plan a setup with many shared or mobile devices. A seat is for one person, so a shared workstation needs one seat per user.",
  ),
  "/products/adobe-illustrator-teams": adobeFaqs(
    "Illustrator for Teams",
    "Adobe's activation guidance for Creative Cloud desktop apps, which includes Illustrator, allows a named user to be signed in on two computers at a time; a third sign-in prompts them to sign out of another. The seat belongs to one person, so a shared workstation needs one seat per user.",
  ),

  "/cad-software": [
    {
      topic: "transfer",
      question: "An engineer is leaving. Can we move their AutoCAD or Revit seat to someone else?",
      answer:
        "Yes. Autodesk subscriptions are named-user: one seat belongs to one person and cannot be shared or pooled, but the account administrator can reassign it to another individual, who needs their own Autodesk ID. Autodesk limits how often seats can be reassigned, so plan swaps rather than rotating a seat daily. TechZoid helps with assigning seats to named users.",
    },
    { topic: "gst", question: "Will we get a GST invoice for Autodesk software, and is GST extra?", answer: GST_ANSWER },
    {
      topic: "delivery",
      question: "How soon can our team start using the software after we order?",
      answer: `${DELIVERY_TIMING} On Autodesk's side, the administrator assigns each seat to a user, who gets an invitation, creates or signs in to their Autodesk Account, and then downloads and installs the product from that account. Provisioning can depend on payment, as set out in TechZoid's terms.`,
    },
    {
      topic: "renewal",
      question: "What happens when our subscription comes up for renewal?",
      answer:
        "Autodesk subscriptions run for a fixed term, and a subscription bought through a reseller is renewed through that reseller rather than by auto-renewal in the Autodesk Account. Autodesk sends renewal notices to the contract manager, and an expired subscription cannot be reactivated, only replaced by a new purchase. TechZoid provides renewal reminders; ask for the renewal terms on your quotation and pull a usage report well before the date so you renew only the seats you need.",
    },
    {
      topic: "cancellation",
      question: "Can we cancel an Autodesk subscription and get a refund?",
      answer:
        "Autodesk's refund policy sets short return windows for subscriptions bought directly from Autodesk, and says that for purchases through resellers the terms vary, so you deal with the seller. Under TechZoid's terms you can cancel before provisioning. After that, TechZoid's refund policy gives a full refund only where Autodesk honours a cancellation window, and otherwise the subscription stays active to the end of its term; you can usually stop renewal by telling TechZoid at least fifteen days before the renewal date. The window for your order is stated on your quotation.",
    },
    {
      topic: "devices",
      question: "How many computers can one named user install and sign in on?",
      answer:
        "Autodesk's subscription terms let a named user install the software on up to three devices but use it on only one device at a time, signing out on one machine before signing in on another. Each seat is for one person, so two people working at the same time need two seats. The terms are written for named-user subscriptions generally; confirm in your Autodesk Account if you are deploying Revit or AutoCAD LT.",
    },
  ],

  "/business-email": [
    {
      topic: "transfer",
      question: "When someone leaves, can we reuse their mailbox licence for the next person?",
      answer:
        "Microsoft 365: yes, the admin unassigns the licence from one user, or deletes that user, and assigns it to another user in the same tenant. Google Workspace: you unassign it and assign it to the next user (this can take up to 24 hours), and on an annual or fixed-term plan deleting a user does not reduce the number of licences you pay for. Zoho Mail: ask us for current terms.",
    },
    {
      topic: "gst",
      question: "Do we get a GST invoice whichever email provider we choose?",
      answer:
        "Yes. TechZoid invoices every order with 18% GST, for Microsoft 365, Google Workspace and Zoho Mail alike, and a GST-registered business can usually claim it as input credit. Prices shown excluding GST on these pages are indicative until a written quotation fixes them.",
    },
    {
      topic: "delivery",
      question: "How quickly can our business email be live on our own domain?",
      answer:
        "Delivery timeline confirmed on your quotation. With any of the three providers the licences are only part of the job: the domain has to be added and verified and the DNS records, including mail routing, pointed at the new service. Moving existing mailboxes is a separate cutover that we can handle.",
    },
    {
      topic: "renewal",
      question: "What happens at renewal with Microsoft 365, Google Workspace and Zoho Mail?",
      answer:
        "Microsoft 365 bought through a Cloud Solution Provider renews automatically by default, and auto-renew can be turned off. Google Workspace's annual or fixed-term plan renews for a year unless auto-renewal is switched off, while its flexible plan is billed monthly and renews monthly until cancelled. For Zoho Mail, ask us for current terms. TechZoid asks for fifteen days' notice if you want renewal stopped.",
    },
    {
      topic: "cancellation",
      question: "If we switch email provider, can we cancel and get a refund?",
      answer:
        "Microsoft 365 through a partner: a prorated refund only within seven days of purchase or renewal, then the term is payable. Google Workspace: the annual or fixed-term plan holds you to the full commitment with no refund for early cancellation, while the flexible plan can be cancelled at any time with charges for the days used. Zoho Mail has its own refund policy, so ask us for current terms. TechZoid's policy is that you can cancel free before provisioning and that the window for subscriptions is stated on your quotation.",
    },
    {
      topic: "devices",
      question: "Can staff read business email on their phones and laptops?",
      answer:
        "Yes on all three. Microsoft 365 Business Basic gives Outlook on the web and Outlook on mobile but not the installed desktop apps (Business Standard and Premium allow up to five PCs or Macs, five tablets and five phones per user). Zoho Mail uses standard mail protocols, so desktop mail programs and phones connect without special software. Google Workspace is used through the browser and mobile apps; ask us for the current device-management options by plan.",
    },
  ],
};

/**
 * Merges a page's own questions with its six buyer questions. An existing question on the same
 * subject (a second "can a seat move" or "do I get a GST invoice") is dropped in favour of the checked
 * one, so a page never answers the same thing twice in different words.
 */
const SAME_SUBJECT: Record<BuyerFaq["topic"], RegExp> = {
  transfer: /\b(move|reassign|transfer|give|share)\b.*\b(seat|licen[cs]e|subscription)|seat (move|transfer)|move a seat/i,
  gst: /GST invoice/i,
  delivery: /^(how (soon|long|quickly)).*(order|start|use|live)/i,
  renewal: /what happens (at|on|when).*renew|renew automatically|renew on its own/i,
  cancellation: /\b(cancel|refund)\b/i,
  devices: /how many (devices|computers|pcs)|devices? can i use/i,
};

export function withBuyerFaqs<T extends { question: string; answer: string }>(
  path: string,
  own: T[],
  /** Keep only these buyer topics, for a page that shows a short FAQ list. */
  topics?: ReadonlyArray<BuyerFaq["topic"]>,
): Array<{ question: string; answer: string }> {
  const all = BUYER_FAQS[path];
  if (!all) return own;
  const buyer = topics ? topics.map((topic) => all.find((faq) => faq.topic === topic)).filter((faq): faq is BuyerFaq => Boolean(faq)) : all;
  const kept = own.filter((faq) => !buyer.some((b) => SAME_SUBJECT[b.topic].test(faq.question)));
  return [...kept, ...buyer.map(({ question, answer }) => ({ question, answer }))];
}
