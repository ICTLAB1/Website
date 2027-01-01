/**
 * How a buyer confirms a licence themselves. Every link goes to the publisher's own help pages (Microsoft Learn,
 * Adobe Help, Autodesk Support); nothing here links to a third party. The steps are limited to what those pages say.
 */
export type LicenceCheck = {
  id: string;
  publisher: string;
  where: string;
  summary: string[];
  links: Array<{ label: string; href: string }>;
};

export const LICENCE_CHECKS: LicenceCheck[] = [
  {
    id: "microsoft-365",
    publisher: "Microsoft 365 (subscriptions)",
    where: "Microsoft 365 admin centre",
    summary: [
      "Sign in to the Microsoft 365 admin centre with your administrator account. Your subscriptions and the licences you have bought appear under Billing, on the Licenses page, and each licence can be assigned to a user from there or from Users > Active users.",
      "If the subscription is in your company's own tenant and shows there, it is held by your organisation with Microsoft.",
    ],
    links: [
      {
        label: "Assign or unassign licenses in the Microsoft 365 admin center",
        href: "https://learn.microsoft.com/en-us/microsoft-365/admin/manage/assign-licenses-to-users",
      },
      {
        label: "Buy or remove licenses for a Microsoft business subscription",
        href: "https://learn.microsoft.com/en-us/microsoft-365/commerce/licenses/buy-licenses",
      },
    ],
  },
  {
    id: "microsoft-volume-licensing",
    publisher: "Microsoft volume licensing",
    where: "Microsoft 365 admin centre, Volume licensing",
    summary: [
      "Microsoft retired its Volume Licensing Service Center in April 2024. Volume licensing agreements are now viewed in the Microsoft 365 admin centre: go to Billing > Your products, open the Volume licensing tab and select View contracts. You need a volume licensing role to see it.",
      "The Contracts page lists your License IDs, and you can create a licence summary from it.",
    ],
    links: [
      {
        label:
          "View volume licensing contracts in the Microsoft 365 admin center",
        href: "https://learn.microsoft.com/microsoft-365/commerce/view-vl-contracts",
      },
      {
        label: "Manage volume licensing agreements",
        href: "https://learn.microsoft.com/microsoft-365/commerce/manage-volume-licensing",
      },
    ],
  },
  {
    id: "adobe",
    publisher: "Adobe",
    where: "Adobe Admin Console",
    summary: [
      "Sign in to the Adobe Admin Console with your administrator account. Products are managed from the Products page, where the Overview tab shows how many licences you have assigned out of the total you hold for each product.",
    ],
    links: [
      {
        label: "Adobe Admin Console overview",
        href: "https://helpx.adobe.com/business/teams/setup-and-onboarding/explore-admin-console/adobe-admin-console-overview.html",
      },
      {
        label: "Assign products to users in Admin Console",
        href: "https://helpx.adobe.com/business/enterprise/products-entitlements/manage-products/assign-products.html",
      },
    ],
  },
  {
    id: "autodesk",
    publisher: "Autodesk",
    where: "Autodesk Account",
    summary: [
      "Sign in to your Autodesk Account. Under Billing and Orders you can view your subscriptions and contracts, and under Products and Services each product tile has a View Details option that shows its subscriptions. What you see depends on your role in the account.",
    ],
    links: [
      {
        label: "Manage subscriptions for your account",
        href: "https://www.autodesk.com/learn/ondemand/tutorial/manage-subscriptions-for-your-account",
      },
      {
        label: "Autodesk Account basics",
        href: "https://www.autodesk.com/support/account/manage",
      },
    ],
  },
];
