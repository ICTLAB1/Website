import type { Answer } from "./answers";

/** Answer boxes for the Microsoft 365 article and the four December 2026 guides. Same rules as answers.ts. */
export const PROMPT18_ANSWERS: Record<string, Answer> = {
  "/blog/what-is-microsoft-365-plans-apps-price-india": {
    brand: "microsoft",
    answer:
      "Microsoft 365 is Microsoft's subscription for the Office apps, business email, Teams and cloud storage. In India, Business Basic is {{price:microsoft-365-business-basic}}, Business Standard is {{price:microsoft-365-business-standard}} and Business Premium is {{price:microsoft-365-business-premium}} per user per year, excluding GST, for organisations of up to 300 seats. TechZoid is {reseller}.",
    qas: [],
  },
  "/blog/best-architecture-software-india": {
    brand: "multi",
    answer:
      "The best architecture software depends on what you deliver. Sole architects usually start with AutoCAD LT or SketchUp Pro, small practices with AutoCAD or Revit LT, and firms on BIM-coordinated projects with Revit or the AEC Collection. TechZoid quotes all of these, with prices excluding GST and a GST invoice, and recommends a seat mix for your team.",
    qas: [],
  },
  "/blog/adobe-premiere-pro-price-in-india": {
    brand: "adobe",
    answer:
      "Premiere Pro for Teams costs {{annual:adobe-premiere-pro-teams}} in India, excluding GST, per named user on an annual subscription. It suits teams whose editors mainly cut video; Creative Cloud All Apps is worth pricing when editors also use other Adobe applications. TechZoid is {reseller} and quotes with a GST invoice.",
    qas: [],
  },
  "/blog/teams-vs-google-meet-vs-zoom-for-business": {
    brand: "multi",
    answer:
      "Microsoft Teams comes with Microsoft 365 Business Basic, Standard and Premium, and Google Meet comes with every Google Workspace plan, so most businesses already own a meeting tool. Teams allows up to 300 participants on business plans; Meet recording needs Google Business Standard or above. TechZoid supplies both suites and does not sell Zoom.",
    qas: [],
  },
  "/blog/best-hp-business-laptops-india": {
    brand: "multi",
    answer:
      "TechZoid lists four HP business notebooks: the HP 240R, 245, 250R and 255 G10. They differ in screen size, processor family, memory and warranty, and each is quoted to its exact build. They ship without Windows, so plan the licence and image first. Prices are on request, with a GST invoice.",
    qas: [],
  },
};
