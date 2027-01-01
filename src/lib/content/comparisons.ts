/**
 * Side-by-side plan tables.
 *
 * Only which products sit in which column is written here. Every price, term and feature in a table is read from the
 * catalogue when the page renders, and a plan with no catalogue price shows "Get today's price". The wording around the
 * tables describes how to choose; it states no price, saving, customer count or rating.
 */
export type Comparison = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** Product slugs, one per column, in order. */
  products: string[];
  /** A line under the table on how to choose. */
  choosing: string[];
  microsoftNotice?: boolean;
  related: Array<{ href: string; label: string }>;
};

export const COMPARISONS_UPDATED = "2027-01-02";

export const COMPARISONS: Record<string, Comparison> = {
  "microsoft-365-business-plans-compared": {
    slug: "microsoft-365-business-plans-compared",
    title: "Microsoft 365 Business Basic, Standard and Premium compared",
    description:
      "Microsoft 365 Business Basic, Standard and Premium side by side, with the catalogue price excluding GST for each and a quick way to ask for the one you want.",
    h1: "Microsoft 365 Business Basic, Standard and Premium compared",
    intro:
      "The three Microsoft 365 business plans side by side. Prices and listed features come from our catalogue; a plan with no price shows Get today's price.",
    products: [
      "microsoft-365-business-basic",
      "microsoft-365-business-standard",
      "microsoft-365-business-premium",
    ],
    choosing: [
      "Check the listed features for each plan against what your team uses every day, then ask us for a written quotation for the plan you choose. The price is fixed in the quotation.",
    ],
    microsoftNotice: true,
    related: [
      {
        href: "/microsoft-365-business-basic-price-in-india",
        label: "Microsoft 365 Business Basic price in India",
      },
    ],
  },
  "office-ltsc-2024-vs-microsoft-365": {
    slug: "office-ltsc-2024-vs-microsoft-365",
    title: "Office LTSC 2024 vs Microsoft 365 compared",
    description:
      "Office LTSC 2024 (one-time licence) next to Microsoft 365 Apps for business (subscription), with catalogue prices excluding GST and a quick way to ask for either.",
    h1: "Office LTSC 2024 vs Microsoft 365",
    intro:
      "Office LTSC 2024 is a one-time licence. Microsoft 365 Apps for business is a subscription. The table shows what our catalogue lists for each.",
    products: [
      "microsoft-office-ltsc-standard-2024",
      "microsoft-office-ltsc-professional-plus-2024",
      "microsoft-365-apps-for-business",
    ],
    choosing: [
      "A one-time licence and a subscription are paid for differently and kept up to date differently. Tell us how many people need it and how they work, and we will quote the one that fits.",
    ],
    microsoftNotice: true,
    related: [],
  },
  "autocad-vs-autocad-lt": {
    slug: "autocad-vs-autocad-lt",
    title: "AutoCAD vs AutoCAD LT compared",
    description:
      "AutoCAD and AutoCAD LT side by side, with catalogue prices excluding GST and a quick way to ask for either.",
    h1: "AutoCAD vs AutoCAD LT",
    intro:
      "AutoCAD LT is the 2D drafting product; AutoCAD is the full product. The table shows what our catalogue lists for each.",
    products: ["autocad-lt", "autocad"],
    choosing: [
      "Our article on AutoCAD vs AutoCAD LT explains the difference in plain words. If you are unsure which your team needs, ask and we will help you choose.",
    ],
    related: [
      {
        href: "/blog/autocad-vs-autocad-lt",
        label: "AutoCAD vs AutoCAD LT: which to buy",
      },
    ],
  },
  "adobe-creative-cloud-pro-vs-single-app": {
    slug: "adobe-creative-cloud-pro-vs-single-app",
    title: "Adobe Creative Cloud Pro vs a single app compared",
    description:
      "Adobe Creative Cloud Pro for Teams next to Single App for Teams, with catalogue prices excluding GST and a quick way to ask for either.",
    h1: "Adobe Creative Cloud Pro vs a single app",
    intro:
      "Creative Cloud Pro for Teams covers the full set of Adobe creative apps; Single App for Teams covers one app of your choice. The table shows what our catalogue lists for each.",
    products: [
      "adobe-creative-cloud-pro-teams-with-adobe-stock",
      "adobe-creative-cloud-single-app-teams",
    ],
    choosing: [
      "Count how many of your people use more than one Adobe app. Ask us and we will quote both ways so you can compare.",
    ],
    related: [],
  },
  "google-workspace-plans-compared": {
    slug: "google-workspace-plans-compared",
    title: "Google Workspace plans compared",
    description:
      "Google Workspace Business Starter, Standard, Plus and Enterprise side by side, with a quick way to ask for today's price and our migration help.",
    h1: "Google Workspace plans compared",
    intro:
      "The four Google Workspace plans we quote. Google Workspace is quoted in writing, so each plan shows Get today's price until you ask for a quotation.",
    products: [
      "google-workspace-business-starter",
      "google-workspace-business-standard",
      "google-workspace-business-plus",
      "google-workspace-enterprise",
    ],
    choosing: [
      "Tell us how many people need it and whether you are moving from another mail system. We quote the plan and can help with the migration.",
    ],
    related: [
      {
        href: "/google-workspace-price-in-india",
        label: "Google Workspace price in India",
      },
    ],
  },
};
