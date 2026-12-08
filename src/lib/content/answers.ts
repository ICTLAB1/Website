/**
 * The plain answers at the top of the money pages, and the short question-and-answer
 * headings under them — the shape search engines and AI assistants quote from.
 *
 * Every figure is a `{{price:<slug>}}` / `{{gst:<slug>}}` token resolved from the catalogue when
 * the page renders. `{reseller}` becomes "an Autodesk reseller" unless the site holds a
 * current, published partner designation for the brand, in which case it names that
 * designation: this file never states a partner level of its own.
 */
import { COMPETITOR_ANSWERS } from "./answers-competitor";
import { PROMPT18_ANSWERS } from "./answers-prompt18";
import { GUIDE_ANSWERS } from "./answers-guides";

export type Answer = {
  brand: "adobe" | "autodesk" | "microsoft" | "zoho" | "multi";
  answer: string;
  qas: Array<{ q: string; a: string }>;
  /** A price article the page links to, by blog slug. Shown only if that article is published. */
  guide?: { slug: string; label: string };
  /** For a landing page about one product: the product whose price it states, for Product and Offer markup. */
  schemaProduct?: string;
};

const AUTOCAD: Answer = {
  brand: "autodesk",
  answer:
    "AutoCAD is Autodesk's software for 2D drafting and 3D design, sold as a named-user subscription. It costs {{annual:autocad}} in India (1-year subscription), and it suits architects, engineers, drafters and construction teams. TechZoid is {reseller}.",
  qas: [
    { q: "How much does AutoCAD cost in India?", a: "AutoCAD is {{annual:autocad}}, or {{gst:autocad}} including 18% GST. The price is indicative and fixed by a written quotation." },
    { q: "Which is better, AutoCAD or AutoCAD LT?", a: "It depends on the work. AutoCAD LT ({{annual:autocad-lt}}) covers 2D drafting and documentation. AutoCAD ({{annual:autocad}}) adds 3D modelling and the industry toolsets. If your team only drafts in 2D, LT is usually enough." },
    { q: "Is AutoCAD a subscription or a one-time purchase?", a: "AutoCAD is a named-user subscription, not a one-time purchase. A seat is assigned to a person and can be reassigned when they leave." },
  ],
  guide: { slug: "autocad-subscription-price-in-india", label: "AutoCAD price in India: the full price guide" },
};

const REVIT: Answer = {
  brand: "autodesk",
  answer:
    "Revit is Autodesk's building information modelling (BIM) software for architecture, structural and MEP design. It costs {{annual:revit}} in India, and it suits architects, structural and MEP engineers and construction teams. TechZoid is {reseller}.",
  qas: [
    { q: "How much does Revit cost in India?", a: "Revit is {{annual:revit}}, or {{gst:revit}} including 18% GST. The price is indicative and fixed by a written quotation." },
    { q: "Which is better, Revit or AutoCAD?", a: "Revit is for BIM: one model from which plans, sections and schedules are produced. AutoCAD ({{annual:autocad}}) is for drafting. Many practices use both; our [Revit vs AutoCAD](/blog/revit-vs-autocad) article explains the choice." },
    { q: "Is Revit a subscription or a one-time purchase?", a: "Revit is a named-user subscription, not a one-time purchase." },
  ],
};

const ANSWERS: Record<string, Answer> = {
  "/autocad": { ...AUTOCAD, schemaProduct: "autocad" },
  "/products/autocad": AUTOCAD,
  "/products/autocad-lt": {
    brand: "autodesk",
    answer:
      "AutoCAD LT is the 2D drafting and documentation version of AutoCAD, sold as an annual named-user subscription. It costs {{annual:autocad-lt}} in India, and it suits teams that draft in 2D. TechZoid is {reseller}.",
    qas: [
      { q: "How much does AutoCAD LT cost in India?", a: "AutoCAD LT is {{annual:autocad-lt}}, or {{gst:autocad-lt}} including 18% GST. The price is indicative and fixed by a written quotation." },
      { q: "Which is better, AutoCAD LT or AutoCAD?", a: "AutoCAD LT covers 2D drafting and documentation and costs less. AutoCAD ({{annual:autocad}}) adds 3D modelling and the industry toolsets. Choose LT if your team only drafts in 2D; our [AutoCAD vs AutoCAD LT](/blog/autocad-vs-autocad-lt) article explains the difference." },
      { q: "Is AutoCAD LT a subscription?", a: "Yes. It is sold as an annual named-user subscription, not a one-time purchase." },
    ],
    guide: { slug: "autocad-subscription-price-in-india", label: "AutoCAD price in India: the full price guide" },
  },
  "/revit": { ...REVIT, schemaProduct: "revit" },
  "/products/revit": REVIT,
  "/cad-software": {
    brand: "autodesk",
    answer:
      "CAD software is used to draft and design in 2D and 3D. In India, AutoCAD costs {{annual:autocad}} and AutoCAD LT {{annual:autocad-lt}}, and Fusion is {{annual:fusion-360}}. TechZoid is {reseller}, and quotes every product on a written quotation with a GST invoice.",
    qas: [
      { q: "How much does CAD software cost in India?", a: "The prices for AutoCAD LT, AutoCAD and Fusion are in the answer above, per user per year excluding GST. They are indicative, and a written quotation fixes the final amount." },
      { q: "Which CAD software should a small firm buy?", a: "For 2D drafting only, AutoCAD LT is usually enough. For 3D modelling or an industry toolset, buy AutoCAD. For product design and manufacturing, look at Fusion." },
    ],
    guide: { slug: "autocad-subscription-price-in-india", label: "AutoCAD price in India: the full price guide" },
  },
  "/bim-software": {
    brand: "autodesk",
    answer:
      "BIM software builds one data-rich model of a building from which drawings and schedules are produced. In India, Revit costs {{annual:revit}}, and the AEC Collection, which bundles several Autodesk tools, costs {{annual:aec-collection}}. TechZoid is {reseller}.",
    qas: [
      { q: "How much does BIM software cost in India?", a: "The Revit and AEC Collection prices are in the answer above, per user per year excluding GST. They are indicative, and a written quotation fixes the final amount." },
      { q: "Which is better, Revit or the AEC Collection?", a: "Revit alone suits a person who only models. The AEC Collection suits a person who uses several Autodesk tools, where a collection can cost less than separate subscriptions." },
    ],
  },
  "/architecture-software": {
    brand: "autodesk",
    answer:
      "Architecture software is used to design, document and present buildings, from 2D drawings to a full BIM model. In India, Revit costs {{annual:revit}} and AutoCAD, which includes the Architecture toolset, costs {{annual:autocad}}. TechZoid is {reseller}, and quotes every product on a written quotation with a GST invoice.",
    qas: [
      { q: "How much does architecture software cost in India?", a: "The Revit and AutoCAD prices are in the answer above, per user per year excluding GST. They are indicative, and a written quotation fixes the final amount." },
      { q: "Which architecture software should a small practice buy?", a: "A practice that delivers BIM models buys Revit. A practice that mainly produces 2D drawings can start with AutoCAD or AutoCAD LT. The page compares the options." },
    ],
  },
  "/video-editing-software": {
    brand: "multi",
    answer:
      "Video editing software cuts footage into a finished film, and post-production software adds motion graphics, effects and sound. In India, Adobe Premiere Pro for Teams costs {{annual:adobe-premiere-pro-teams}}, After Effects for Teams {{annual:adobe-after-effects-teams}} and Creative Cloud All Apps for Teams {{annual:adobe-creative-cloud-all-apps-teams}}. TechZoid quotes each on a written quotation with a GST invoice.",
    qas: [
      { q: "How much does video editing software cost in India?", a: "The Premiere Pro, After Effects and Creative Cloud All Apps prices are in the answer above, per named user per year excluding GST. They are indicative, and a written quotation fixes the final amount." },
      { q: "Should an editor buy Premiere Pro or Creative Cloud All Apps?", a: "Premiere Pro alone suits an editor who only cuts footage. All Apps suits a person who also uses After Effects, Audition and the other applications, where one subscription can cost less than several single-app seats." },
    ],
  },
  "/microsoft-365": {
    brand: "microsoft",
    answer:
      "Microsoft 365 is Microsoft's subscription for Office apps, business email, Teams and security. In India, Business Basic is {{price:microsoft-365-business-basic}}, Business Standard is {{price:microsoft-365-business-standard}} and Business Premium is {{price:microsoft-365-business-premium}} per user per year, excluding 18% GST, for organisations of up to 300 seats. TechZoid is {reseller}.",
    qas: [
      { q: "How much does Microsoft 365 cost in India?", a: "The three Business plan prices are in the answer above. They are per user per year, GST is charged at 18% on top, and a written quotation confirms the final amount. Enterprise plans are on our [enterprise plans and pricing](/microsoft-365-enterprise-plans-and-pricing) page." },
      { q: "Which Microsoft 365 plan should a business choose?", a: "Basic gives web and mobile Office without the desktop apps. Standard adds the desktop apps. Premium adds device management and advanced threat protection. See the [business plans and pricing](/microsoft-365-business-plans-and-pricing) page." },
      { q: "Is there a user limit?", a: "Microsoft 365 Business plans are for organisations of up to 300 seats. Larger organisations use the enterprise plans." },
    ],
  },
  "/products/microsoft-365-business-standard": {
    brand: "microsoft",
    answer:
      "Microsoft 365 Business Standard includes the installed desktop versions of Word, Excel, PowerPoint and Outlook, plus business email on your own domain, Microsoft Teams and 1 TB of OneDrive storage per user. It suits office staff who work in those apps all day, including offline; if people only need email and the web apps, Business Basic costs less. It is for organisations of up to 300 users. It costs {{annual:microsoft-365-business-standard}}, excluding GST, or {{gst:microsoft-365-business-standard}} including 18% GST, per user per year on an annual commitment billed yearly.",
    qas: [
      { q: "How much does Microsoft 365 Business Standard cost in India?", a: "{{annual:microsoft-365-business-standard}}, or {{gst:microsoft-365-business-standard}} per user per year including 18% GST. The price is indicative and fixed by a written quotation." },
      { q: "What is the difference between Business Basic and Business Standard?", a: "Business Basic ({{annual:microsoft-365-business-basic}}) has web and mobile Office only. Business Standard adds the installed desktop Office applications." },
      { q: "Which is better, Business Standard or Business Premium?", a: "Premium ({{annual:microsoft-365-business-premium}}) adds device management, advanced threat protection and information protection to Standard. Choose Premium if you want to manage laptops and protect data without separate tools." },
    ],
  },
  "/products/microsoft-office-ltsc-professional-plus-2024": {
    brand: "microsoft",
    answer:
      "Office LTSC Professional Plus 2024 is Microsoft's volume-licensed, one-time-purchase Office suite for organisations. It costs {{price:microsoft-office-ltsc-professional-plus-2024}} per licence in India, excluding GST, and it suits organisations that want a fixed Office version without a subscription. TechZoid is {reseller}.",
    qas: [
      { q: "How much does Office LTSC Professional Plus 2024 cost in India?", a: "{{price:microsoft-office-ltsc-professional-plus-2024}} per licence excluding GST, or {{gst:microsoft-office-ltsc-professional-plus-2024}} including 18% GST. The price is indicative and fixed by a written quotation." },
      { q: "Which is better, Office LTSC or Microsoft 365?", a: "Office LTSC is bought once and stays on a fixed version. Microsoft 365 is a subscription that adds email, Teams and cloud services and keeps updating. Our [Office 2024 vs Microsoft 365](/blog/microsoft-office-ltsc-2024-vs-microsoft-365) article explains the choice." },
      { q: "Is Office LTSC a subscription?", a: "No. It is a perpetual, volume-licensed purchase." },
    ],
  },
  "/price-list": {
    brand: "multi",
    answer:
      "TechZoid's price list shows every product we supply with its annual price per user in rupees, excluding 18% GST. For example, AutoCAD is {{annual:autocad}}, Microsoft 365 Business Standard is {{annual:microsoft-365-business-standard}} and Adobe Creative Cloud All Apps for Teams is {{annual:adobe-creative-cloud-all-apps-teams}}. Prices are indicative and confirmed on a written quotation. TechZoid supplies Microsoft, Adobe, Autodesk and Zoho software.",
    qas: [
      { q: "Are these prices final?", a: "No. Prices on the website are indicative and exclude GST. A written quotation, which takes account of your quantity and licensing programme, fixes the price." },
      { q: "Do the prices include GST?", a: "No. Every order is invoiced with 18% GST on top. GST-registered buyers can usually claim it as input credit." },
    ],
  },
  "/zoho-workplace": {
    brand: "zoho",
    answer:
      "Zoho Workplace is Zoho's business email and collaboration suite. It costs {{annual:zoho-workplace}} in India on the Standard plan (annual billing), and it suits small and mid-sized businesses that want email with office apps in one subscription.",
    qas: [
      { q: "How much does Zoho Workplace cost in India?", a: "Zoho Workplace Standard is {{annual:zoho-workplace}}, or {{gst:zoho-workplace}} including 18% GST. The price is indicative and fixed by a written quotation." },
      { q: "What is the difference between Zoho Mail and Zoho Workplace?", a: "Zoho Mail is business email, from {{annual:zoho-mail}}. Zoho Workplace adds Zoho's office and collaboration applications to the email." },
    ],
    guide: { slug: "zoho-pricing-in-india-how-it-works", label: "Zoho pricing in India: how it works" },
  },
  "/products/zoho-workplace": {
    brand: "zoho",
    answer:
      "Zoho Workplace is Zoho's business email and collaboration suite. It costs {{annual:zoho-workplace}} in India on the Standard plan (annual billing), and it suits small and mid-sized businesses that want email with office apps in one subscription.",
    qas: [
      { q: "How much does Zoho Workplace cost in India?", a: "Zoho Workplace Standard is {{annual:zoho-workplace}}, or {{gst:zoho-workplace}} including 18% GST. The price is indicative and fixed by a written quotation." },
      { q: "Is Zoho Workplace billed monthly or annually?", a: "The Zoho prices in our catalogue are annual, per user. Ask for a quotation if you want a different term." },
    ],
    guide: { slug: "zoho-pricing-in-india-how-it-works", label: "Zoho pricing in India: how it works" },
  },
  "/products/windows-11-pro-upgrade": {
    brand: "microsoft",
    answer:
      "Windows 11 Pro costs {{price:windows-11-pro-upgrade}} per device in India, excluding GST, or {{gst:windows-11-pro-upgrade}} including 18% GST. That is the upgrade licence in our catalogue: a one-time, perpetual licence that takes a device running Windows 11 Home up to Pro, with domain join, BitLocker and Group Policy. Microsoft sells Windows through retail, preinstalled (OEM) and commercial licensing channels, and this is a commercial licence for organisations; a full Windows 11 Pro licence for a PC with no qualifying Windows is quoted on request.",
    qas: [
      { q: "How much does the Windows 11 Pro upgrade cost in India?", a: "{{price:windows-11-pro-upgrade}} per device excluding GST, or {{gst:windows-11-pro-upgrade}} including 18% GST. The price is indicative and fixed by a written quotation." },
      { q: "What is the difference between the upgrade and a full licence?", a: "The upgrade moves a device that already has Windows 11 Home to Pro. A full Windows 11 Pro licence is for a device with no qualifying Windows licence, and is quoted on request." },
    ],
    guide: { slug: "windows-11-pro-upgrade-licence-price-in-india", label: "Windows licence cost in India: the full price guide" },
  },
  "/products/maya": {
    brand: "autodesk",
    answer:
      "Autodesk Maya is 3D animation, modelling and effects software, licensed per named user. It costs {{annual:maya}} in India (1-year subscription), and it suits animation, VFX and games studios. A studio counts one seat per artist. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/3ds-max": {
    brand: "autodesk",
    answer:
      "Autodesk 3ds Max is 3D modelling, rendering and visualisation software, licensed per named user. It costs {{annual:3ds-max}} in India (1-year subscription), and it suits visualisation, architecture and games teams. A large team counts one seat per person, not per workstation. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/aec-collection": {
    brand: "autodesk",
    answer:
      "The Autodesk AEC Collection bundles Revit, AutoCAD, Civil 3D and other architecture, engineering and construction tools in one named-user subscription. It costs {{annual:aec-collection}} in India (1-year subscription), and it suits teams that use several of them. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/autodesk-civil-3d": {
    brand: "autodesk",
    answer:
      "Autodesk Civil 3D is civil engineering design software for infrastructure and site design, licensed per named user. It costs {{annual:autodesk-civil-3d}} in India (1-year subscription), and it suits civil and infrastructure engineers. It is also part of the AEC Collection. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/adobe-acrobat-pro-teams": {
    brand: "adobe",
    answer:
      "Adobe Acrobat Pro for Teams edits, signs and secures PDFs, with each seat assigned to a named user by an administrator. It costs {{annual:adobe-acrobat-pro-teams}} in India (1-year subscription). Before renewing, check seats in use, e-signature needs and the renewal date. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/windows-server-2025-standard": {
    brand: "microsoft",
    answer:
      "Windows Server 2025 Standard is a core-licensed server operating system for physical or lightly virtualised hosts. A 2-core pack starts at {{price:windows-server-2025-standard}} excluding GST, and every user or device also needs a Client Access Licence. Standard covers two virtual machines per licensed host. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/windows-server-2025-datacenter": {
    brand: "microsoft",
    answer:
      "Windows Server 2025 Datacenter is the core-licensed edition with unlimited virtual machines per licensed host, for heavily virtualised environments. A 2-core pack starts at {{price:windows-server-2025-datacenter}} excluding GST, and every user or device also needs a Client Access Licence. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/visio-plan-1": {
    brand: "microsoft",
    answer:
      "Microsoft Visio Plan 1 is the web version of Visio, for creating and sharing professional diagrams in a browser, licensed per user. It costs {{annual:visio-plan-1}} in India (1-year subscription), against {{annual:visio-plan-2}} for Visio Plan 2, which adds the Visio desktop app. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/visio-plan-2": {
    brand: "microsoft",
    answer:
      "Microsoft Visio Plan 2 gives each user the Visio web app and the Visio desktop app, with advanced diagram types and data linking. It costs {{annual:visio-plan-2}} in India (1-year subscription), against {{annual:visio-plan-1}} for Visio Plan 1, which is web only. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/autodesk-arnold": {
    brand: "autodesk",
    answer:
      "Autodesk Arnold is a rendering engine that turns 3D scenes into final images using global illumination, licensed as an annual named-user subscription. It costs {{annual:autodesk-arnold}} in India (1-year subscription), and it suits studios that render animation and visual effects. TechZoid is {reseller}.",
    qas: [],
  },
  "/products/autodesk-advance-steel": {
    brand: "autodesk",
    answer:
      "Autodesk Advance Steel is 3D modelling software for steel detailing. We do not list a fixed price for it: contact us for current pricing and we reply with a written quotation including GST. Tell us how many detailers will use it and the term you need. TechZoid is {reseller}.",
    qas: [],
  },
  ...COMPETITOR_ANSWERS,
  ...PROMPT18_ANSWERS,
  ...GUIDE_ANSWERS,
};

export function answerFor(path: string): Answer | null {
  return ANSWERS[path] ?? null;
}
