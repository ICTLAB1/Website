import type { Faq } from "./guides";

/**
 * Words and plan facts for the Microsoft 365 plans-and-prices page and the price list.
 *
 * Prices are never typed here: they come from the catalogue (see `lib/catalogue/plan-prices`)
 * and the answers use the same `{{price:…}}` tokens as every other page. What is written
 * here is what the plans include, and each fact was checked against Microsoft Learn on
 * 9 December 2026:
 *
 * - Business plans (Basic, Standard, Premium) and Apps for business — "What is Microsoft 365 for
 *   business", and the "Microsoft 365 and Office 365 plan options" service description (desktop
 *   apps: not in Basic, in Standard and Premium; the three Business plans are for up to 300 users
 *   across the family, enterprise plans have no ceiling).
 * - OneDrive 1 TB per user for the Business plans and E3/E5 ("OneDrive service description"; E3/E5
 *   can be raised).
 * - Mailbox size is deliberately left out: Learn gives 50 GB on one page and 100 GB on another.
 * - Personal and Family are home-use plans. Microsoft's pages for them could not be read on the day
 *   (the site answered 503), so their row states only what is certain and points to the product page.
 */
export const M365_PLAN_ROWS: ReadonlyArray<{
  slug: string;
  desktop: string;
  email: string;
  teams: string;
  onedrive: string;
  limit: string;
  bestFor: string;
}> = [
  {
    slug: "microsoft-365-business-basic",
    desktop: "No (web and mobile apps)",
    email: "Yes",
    teams: "Yes",
    onedrive: "1 TB per user",
    limit: "Up to 300 users",
    bestFor: "People who work in a browser or on a phone and mainly need email, meetings and files",
  },
  {
    slug: "microsoft-365-business-standard",
    desktop: "Yes",
    email: "Yes",
    teams: "Yes",
    onedrive: "1 TB per user",
    limit: "Up to 300 users",
    bestFor: "Office staff who spend the day in Word, Excel, PowerPoint and Outlook",
  },
  {
    slug: "microsoft-365-business-premium",
    desktop: "Yes",
    email: "Yes",
    teams: "Yes",
    onedrive: "1 TB per user",
    limit: "Up to 300 users",
    bestFor: "Standard, plus device management and protection against advanced threats",
  },
  {
    slug: "microsoft-365-apps-for-business",
    desktop: "Yes",
    email: "No",
    teams: "Yes",
    onedrive: "1 TB per user",
    limit: "Up to 300 users",
    bestFor: "People who need the installed Office apps but already have email elsewhere",
  },
  {
    slug: "microsoft-365-e3",
    desktop: "Yes",
    email: "Yes",
    teams: "Yes",
    onedrive: "1 TB per user, can be raised",
    limit: "No seat limit",
    bestFor: "Organisations above 300 users, or that want enterprise security and compliance controls",
  },
  {
    slug: "microsoft-365-e5",
    desktop: "Yes",
    email: "Yes",
    teams: "Yes",
    onedrive: "1 TB per user, can be raised",
    limit: "No seat limit",
    bestFor: "The fullest set of enterprise security, compliance and analytics tools, including Power BI",
  },
  {
    slug: "microsoft-365-personal",
    desktop: "See product page",
    email: "No (home-use plan)",
    teams: "See product page",
    onedrive: "See product page",
    limit: "One person",
    bestFor: "Home use. It is not a business plan",
  },
  {
    slug: "microsoft-365-family",
    desktop: "See product page",
    email: "No (home-use plan)",
    teams: "See product page",
    onedrive: "See product page",
    limit: "Up to six people",
    bestFor: "A household. It is not a business plan",
  },
  {
    slug: "microsoft-365-copilot",
    desktop: "Add-on",
    email: "Add-on",
    teams: "Add-on",
    onedrive: "Add-on",
    limit: "Needs an eligible plan",
    bestFor: "Adding Microsoft 365 Copilot to a plan you already hold",
  },
];

/** "Which plan should you choose?", by what the business needs. */
export const M365_CHOOSE: ReadonlyArray<{ heading: string; body: string }> = [
  {
    heading: "You mainly need email and Teams",
    body: "Business Basic gives everyone email on your own domain, Teams meetings and 1 TB of OneDrive, with Word, Excel and PowerPoint in the browser and on a phone. It is the lowest-cost route for staff who rarely open a large document.",
  },
  {
    heading: "Your people work in Office all day",
    body: "Business Standard adds the installed desktop apps. If anyone builds large spreadsheets, writes long documents or needs to work offline, put them on Standard; Basic and Standard can sit side by side in one tenant.",
  },
  {
    heading: "You want security and managed laptops",
    body: "Business Premium is Standard plus device management and protection against advanced threats. It is the plan for a company that wants to control laptops and protect mail and files without buying separate tools.",
  },
  {
    heading: "You are above 300 users, or need compliance tooling",
    body: "The three Business plans share a 300-user ceiling across the tenant. Beyond that, or where regulation calls for retention, data-loss prevention and investigation tools, the enterprise plans E3 and E5 have no seat limit.",
  },
];

/** The eight buyer questions. Prices are tokens; every statement is Microsoft's own terms or our catalogue. */
export const M365_FAQS: Faq[] = [
  {
    question: "Can Microsoft 365 be paid for monthly, or only yearly?",
    answer:
      "Microsoft sells the Business plans on a monthly commitment or an annual commitment. An annual commitment can be paid month by month or in one payment for the year, and paying for the year is the cheaper way. The prices on this page are the annual commitment, billed yearly. If you want a monthly commitment quoted, ask and we will confirm what is available.",
  },
  {
    question: "Can we claim the GST as input credit?",
    answer:
      "Every order is invoiced with 18% GST on top of the price shown, and a registered business can usually claim it as input credit. Give us your registered entity name and GSTIN before the invoice is raised so that it carries the right details.",
  },
  {
    question: "Can we switch to a different plan later?",
    answer:
      "Yes. Microsoft's way is to buy licences on the new plan, move the users across in the admin centre, then cancel or reduce the old licences. Moving up is straightforward. Moving to a shorter commitment, or cancelling for a refund, depends on the agreement the subscription sits under, so ask us before you commit to a term.",
  },
  {
    question: "Can we mix different plans in one organisation?",
    answer:
      "Yes. A plan is assigned to each person, so desk staff can be on Standard or Premium while occasional users stay on Basic. The one thing to watch is the ceiling: Microsoft counts the three Business plans together, so Basic, Standard and Premium seats added up cannot pass 300 in a tenant.",
  },
  {
    question: "Is there a limit on the number of users?",
    answer:
      "The Business plans, Basic, Standard, Premium and Apps for business, are for organisations of up to 300 users. Microsoft 365 E3 and E5 have no seat limit, so a company that will pass 300 should plan its move to an enterprise plan before it gets there.",
  },
  {
    question: "Will the price change when the subscription renews?",
    answer:
      "It can. Microsoft sets the licence prices, and the figures on this page are indicative until a written quotation confirms them. We quote the price in force when you order and again at renewal, so you see the new figure before you agree to it.",
  },
  {
    question: "Can we cancel a Microsoft 365 subscription?",
    answer:
      "You can turn off recurring billing at any time, and the subscription then runs to the end of its term. A refund for the unused part is only possible if you cancel within seven days of the subscription starting or renewing, which is Microsoft's rule for subscriptions bought from Microsoft or through a partner. Because of that, check the term before you order.",
  },
  {
    question: "Can we move our existing Microsoft 365 subscription to TechZoid?",
    answer:
      "Usually, yes, and into the same tenant, so there is no new tenant to build. Microsoft's route is to buy the same plans, in the same number of licences, through the partner when the current term is close to ending; where that is done, nobody has to reassign licences and users see no break. Tell us your domain, your current plans and when they renew, and we will confirm the route and the timing on the quotation.",
  },
];

/** How buying from TechZoid works, in the order it happens. */
export const M365_BUYING_STEPS: ReadonlyArray<{ heading: string; body: string }> = [
  { heading: "You ask for a quotation", body: "Tell us the plans and the number of people. We reply with a written quotation that fixes the price for your quantity." },
  { heading: "You confirm the order", body: "Send a purchase order or written acceptance. A registered business gives its GSTIN so the invoice is raised correctly." },
  { heading: "We invoice with GST", body: "Every order carries a GST invoice, at 18% on top of the price." },
  { heading: "We set up your tenant", body: "We add your domain, create the users and assign the licences, or add the licences to the tenant you already have." },
  { heading: "Delivery", body: "Delivery timeline confirmed on your quotation." },
  { heading: "Renewals", body: "We tell you before a term ends and quote the renewal, so seats added during the year come back to one renewal date." },
];
