import type { Faq } from "./guides";

/**
 * Prompt 28 (Microsoft 365 Business searches): the extra questions and the opening answers for the Business
 * product pages.
 *
 * Every plan fact below was read on Microsoft Learn on 21 December 2026 and is written here in our own words:
 * - Plan contents (Teams, desktop apps, 300-user limit, formerly-called names): "Microsoft 365 and Office 365
 *   plan options" (office365/servicedescriptions/office-365-platform-service-description/office-365-plan-options).
 * - Business Premium security (Entra ID P1, Intune Plan 1, Defender for Business, Defender for Office 365
 *   Plan 1, Azure Information Protection): "Microsoft 365 for business security overview" and "Microsoft 365
 *   Business Premium security - frequently asked questions" (microsoft-365/admin/security-and-compliance).
 * - Defender for Business: "What is Microsoft Defender for Business?" and "Microsoft Defender for Business
 *   requirements" (defender-business).
 * - "With Teams / Without Teams" on Microsoft's plan page: "Sign up for Microsoft 365 Business Standard"
 *   (microsoft-365/admin/simplified-signup).
 * - Copilot Business as an add-on, up to 300 users, annual commitment: "License options for Microsoft
 *   Copilot" (copilot/plan/copilot-license-options).
 * - Installing the apps, five PCs or Macs per person: "Install Microsoft 365 apps" and "Set up Microsoft 365
 *   apps for business" (microsoft-365/admin/setup).
 * - The free trial: "Try or buy a Microsoft 365 for business subscription" (microsoft-365/commerce).
 *
 * No price is typed here: where an answer needs one it uses a `{{price:slug}}` token, read from the catalogue.
 */

const PARTNER = "TechZoid is a Microsoft Solutions Partner and CSP partner.";

const INSTALL_APPS: Faq = {
  question: "How do I download the Microsoft 365 apps after buying?",
  answer:
    "Once your administrator has given you a licence, sign in at [microsoft365.com](https://www.microsoft365.com/apps) with your work account, choose Install apps, then Microsoft 365 apps, and run the installer that downloads. Each person can install the desktop apps on up to five PCs or Macs. Microsoft's own steps are in its guide, [Install Microsoft 365 apps](https://learn.microsoft.com/microsoft-365/admin/setup/install-applications). If you want us to assign the licences and walk your team through the install, say so on your enquiry.",
};

/** Extra questions, shown ahead of the page's own. Keyed by product slug. */
export const M365_BUSINESS_FAQS: Record<string, Faq[]> = {
  "microsoft-365-business-basic": [
    {
      question: "Is Microsoft 365 Business Basic the same as Office 365 Business Essentials?",
      answer:
        "Yes, in practice. Microsoft's plan list describes Microsoft 365 Business Basic as the plan formerly called Office 365 Business Essentials, so people still search for \"M365 Business Essentials\". It is the same per-user plan with business email on your own domain, Teams, SharePoint, OneDrive and the web and mobile Office apps. To see the plans side by side, use our [Microsoft 365 business plans](/microsoft-365-business-plans-and-pricing) page.",
    },
    {
      question: "How much does Microsoft business email cost in India with Business Basic?",
      answer:
        "Business Basic is the lowest-cost Microsoft 365 plan that includes business email on your own domain, at {{price:microsoft-365-business-basic}} per user per year excluding GST, quoted with a GST invoice. For the other business email options, such as Google Workspace and Zoho Mail, see our [business email](/business-email) page.",
    },
  ],
  "microsoft-365-business-standard": [
    {
      question: "Does Microsoft 365 Business Standard include Teams?",
      answer:
        "Yes. Microsoft's plan comparison lists Teams in Business Standard, alongside business email, SharePoint, OneDrive and the installed desktop Office apps. Microsoft's own sign-up guide also describes a choice between \"With Teams\" and \"Without Teams\" versions of its business plans. Whether the without-Teams version can be ordered for you depends on what Microsoft offers at the time you buy, so tell us if you want it and we will confirm it on your written quotation.",
    },
    {
      question: "Does Microsoft 365 Business Standard include Copilot?",
      answer:
        "No. Copilot is a paid add-on, not part of the plan. Microsoft sells its Copilot Business add-on to organisations of up to 300 users on an annual commitment, and lists Business Standard as an eligible plan. If you want both, see [Microsoft 365 Business Standard with Copilot](/products/microsoft-365-business-standard-with-copilot), which we quote as one line.",
    },
    INSTALL_APPS,
  ],
  "microsoft-365-business-premium": [
    {
      question: "Does Microsoft 365 Business Premium include Entra ID P1 (Azure AD P1)?",
      answer:
        "Yes. Microsoft confirms that Microsoft Entra ID P1, the product that used to be called Azure AD Premium P1, is included with Business Premium. It is the part that lets you use Conditional Access policies. Business Basic and Standard carry Entra ID Free, with security defaults, instead.",
    },
    {
      question: "Does Business Premium include Defender for Business or Defender for Endpoint?",
      answer:
        "Defender for Business is included. Microsoft describes it as endpoint security for businesses of up to 300 users, built on Defender for Endpoint and equal to Defender for Endpoint Plan 1 with some Plan 2 features. Microsoft also says you can add Defender for Endpoint Plan 1 or Plan 2 to a Business Premium subscription if you need the full product. Business Premium also includes Defender for Office 365 Plan 1 for email and files.",
    },
    {
      question: "Does Business Premium include Intune?",
      answer:
        "Yes, Microsoft Intune Plan 1. It lets an administrator manage company laptops and phones, or protect company data inside apps on a personal phone, and it covers iOS, Android, Windows and macOS. If a device is lost or stolen, the administrator can wipe it, or just the company data on it.",
    },
    {
      question: "What are the main security features of Microsoft 365 Business Premium?",
      answer:
        "Per Microsoft's security overview: Entra ID P1 with Conditional Access, Intune Plan 1 for device and app management, Defender for Business to protect devices from ransomware, malware and phishing, Defender for Office 365 Plan 1 for email and files, and Azure Information Protection for labelling and encrypting sensitive data. It is for organisations of up to 300 users. For the longer explanation, read [the security you already own in Business Premium](/blog/microsoft-365-business-premium-security-you-already-own).",
    },
  ],
  "microsoft-365-apps-for-business": [INSTALL_APPS],
  "microsoft-office-home-and-business-2024": [
    {
      question: "Is Office Home & Business 2024 a one-time purchase, and how is it different from Microsoft 365?",
      answer:
        "Office Home & Business 2024 is a one-time purchase for one PC or Mac: you pay once for the version, with the core Office apps and Outlook, and there is no yearly fee. Microsoft 365 is a subscription that you keep paying for, and it adds cloud services and new features as they arrive. The [guide to Office 2024 versus Microsoft 365](/blog/microsoft-office-ltsc-2024-vs-microsoft-365) works through which suits which business.",
    },
  ],
  "microsoft-defender-for-business": [
    {
      question: "Is Defender for Business included in Microsoft 365 Business Premium?",
      answer:
        "Yes. Microsoft 365 Business Premium includes Defender for Business. It is also sold on its own to organisations of up to 300 users, including those on Business Basic or Business Standard, which is the version on this page.",
    },
    {
      question: "What is the difference between Defender for Business and Defender for Endpoint?",
      answer:
        "Defender for Business is built on Defender for Endpoint and is designed for businesses of up to 300 users. Microsoft says it is equal to Defender for Endpoint Plan 1 with some features from Plan 2. Servers need a separate licence, such as Microsoft's Defender for Business servers.",
    },
  ],
  "microsoft-365-business-standard-with-copilot": [
    {
      question: "What is the difference between Business Standard and Business Standard with Copilot?",
      answer:
        "Business Standard with Copilot is the Business Standard plan together with Microsoft's Copilot add-on, quoted as one line. Microsoft sells Copilot Business as an add-on for organisations of up to 300 users with an eligible Business plan, on an annual commitment. If you do not need Copilot, the plain [Business Standard](/products/microsoft-365-business-standard) plan costs less.",
    },
  ],
  "microsoft-365-business-premium-with-copilot": [
    {
      question: "What is the difference between Business Premium and Business Premium with Copilot?",
      answer:
        "Business Premium with Copilot is the Business Premium plan together with Microsoft's Copilot add-on, quoted as one line. Microsoft lists Business Premium as an eligible plan for the Copilot Business add-on, which is for organisations of up to 300 users on an annual commitment. If you do not need Copilot, the plain [Business Premium](/products/microsoft-365-business-premium) plan costs less.",
    },
  ],
};

/**
 * The opening "Quick answer" for the Business pages that had none. Price tokens come from the catalogue.
 * Brand "multi": the partner wording is typed in full, exactly as the owner gave it.
 */
export const M365_BUSINESS_ANSWERS: Record<string, string> = {
  "/products/microsoft-365-business-premium": `Microsoft 365 Business Premium is Business Standard plus the security tools: Intune device management, Entra ID P1 (Conditional Access), Defender for Business and Defender for Office 365 Plan 1, with the installed Office apps, business email on your own domain, Teams and 1 TB of OneDrive per user. It is for organisations of up to 300 users, with a GST invoice. ${PARTNER}`,
  "/products/microsoft-365-apps-for-business": `Microsoft 365 Apps for business gives each user the installed Word, Excel, PowerPoint and Outlook desktop apps on up to five PCs or Macs, without a hosted email mailbox. It suits people who need the desktop apps but already have email elsewhere, for organisations of up to 300 users, with a GST invoice. ${PARTNER}`,
  "/products/microsoft-defender-for-business": `Microsoft Defender for Business is endpoint security for businesses of up to 300 users, built on Microsoft Defender for Endpoint, to protect laptops and phones from ransomware, malware and phishing. It is included in Microsoft 365 Business Premium and is also sold on its own, with a GST invoice. ${PARTNER}`,
  "/products/microsoft-office-home-and-business-2024": `Microsoft Office Home & Business 2024 is a one-time purchase of Word, Excel, PowerPoint and Outlook for a single PC or Mac, with no yearly fee, with a GST invoice. A company that wants email, Teams and cloud storage as well should look at the Microsoft 365 Business plans. ${PARTNER}`,
};

/** The opening answer for Business Basic and Business Standard, with the old name and the partner line. */
export const M365_BASIC_ANSWER = `Microsoft 365 Business Basic, previously called Office 365 Business Essentials, includes the web and mobile versions of Word, Excel and PowerPoint, business email on your own domain, Microsoft Teams and 1 TB of OneDrive storage per user. It does not include the desktop apps, so it suits teams that work in a browser or on a phone and mainly need email, meetings and file storage. It is for organisations of up to 300 users. ${PARTNER}`;

export const M365_STANDARD_ANSWER = `Microsoft 365 Business Standard includes the installed desktop versions of Word, Excel, PowerPoint and Outlook, plus business email on your own domain, Microsoft Teams and 1 TB of OneDrive storage per user. It suits office staff who work in those apps all day, including offline; if people only need email and the web apps, Business Basic costs less. It is for organisations of up to 300 users. ${PARTNER}`;

/** Added to the plans hub: the Business-versus-Enterprise answer and the free-trial answer, from Microsoft's own pages. */
export const M365_HUB_FAQS: Faq[] = [
  {
    question: "What is the difference between Microsoft 365 Business and Enterprise plans?",
    answer:
      "The Business plans (Basic, Standard, Premium and Apps for business) are for organisations of up to 300 users. The Enterprise plans, such as E3 and E5, have no seat limit and add the stronger identity, security and compliance tools that larger organisations use. See [Microsoft 365 enterprise plans and pricing](/microsoft-365-enterprise-plans-and-pricing) to compare them.",
  },
  {
    question: "Is there a free trial of Microsoft 365 Business Basic, Standard or Premium?",
    answer:
      "Microsoft offers a free one-month trial for Microsoft 365 Business Basic, Business Standard, Business Premium, Defender for Business and Apps for business, with 25 licences for the length of the trial. Microsoft says a trial converts to a paid subscription at the end unless you turn off recurring billing in the admin center first. The terms are Microsoft's and can change; its own guide is [Try or buy a Microsoft 365 for business subscription](https://learn.microsoft.com/microsoft-365/commerce/try-or-buy-microsoft-365).",
  },
];
