/**
 * Own-words descriptions for product pages whose catalogue entry is a single line.
 *
 * Each entry paraphrases the publisher's own product page, whose address is kept in `sourceUrl`
 * so the claim can be checked. Nothing here is a price, a stock position, a delivery time or a
 * customer figure; those come from the catalogue or are left to the written quotation.
 *
 * Wording is written page by page. Where two products are close neighbours, each entry says what
 * separates it from the other rather than repeating the same paragraph with a different name.
 */
export type ProductDepth = {
  sourceUrl: string;
  /** Date the publisher's page was read, ISO. */
  checked: string;
  heading?: string;
  what: string;
  includesHeading?: string;
  includes: string[];
  suits: string;
  /** May contain `[label](/path)` links to sibling products. */
  compare: string;
  /** What we add on top of the licence; the licence and price themselves are generated from the catalogue. */
  buying: string;
};

export const PRODUCT_DEPTH: Record<string, ProductDepth> = {
  "office-365-f3": {
    sourceUrl: "https://learn.microsoft.com/office365/servicedescriptions/office-365-platform-service-description/office-365-plan-options",
    checked: "2026-12-11",
    what: "Office 365 F3 is Microsoft's cloud subscription for frontline staff: the people on a shop floor, a counter or a delivery round who need email, chat and shared documents but do not sit at a desk all day. It is a cloud-only plan, so there is no installed desktop copy of Word or Excel behind it.",
    includes: [
      "Office apps in the web browser and on mobile, rather than installed desktop apps",
      "A mailbox through Exchange Online at its lighter Kiosk level",
      "Access to SharePoint Online and OneDrive for shared files",
      "Microsoft Teams for chat, calls and meetings",
    ],
    suits: "It fits organisations that want every employee on one Microsoft sign-in, including the ones who only check a rota, read a notice or answer a message between tasks. A site manager who builds spreadsheets all day belongs on a fuller plan.",
    compare: "The same frontline idea is also sold as [Microsoft 365 F3](/products/microsoft-365-f3), which Microsoft lists alongside it in one comparison column. Moving up to [Office 365 E1](/products/office-365-e1) gives a person a full-size mailbox and the complete online suite for desk-based work.",
    buying: "Frontline plans are usually bought for many people at once, so send us the headcount and we will confirm the right edition and write the quotation, with a GST invoice following the order.",
  },
  "microsoft-365-f3": {
    sourceUrl: "https://learn.microsoft.com/microsoft-365/frontline/switch-from-enterprise-to-frontline?view=o365-worldwide",
    checked: "2026-12-11",
    what: "Microsoft 365 F3 is the frontline bundle from Microsoft, made for staff who work on their feet and on phones or tablets: retail assistants, clinic and warehouse teams, field and shift workers. Compared with the standard business plans it is deliberately lighter, and it keeps those workers inside the same company directory and security controls as everyone else.",
    includes: [
      "Microsoft 365 apps for the web and mobile; the desktop copies of Word, Excel and Outlook are not part of it",
      "An Exchange Online mailbox, used through Outlook on the web",
      "Teams for meetings, chat, channels and apps",
      "SharePoint access for shared material such as training notes, and OneDrive for personal files",
      "Windows Enterprise rights, Intune device management and Entra ID P1 identity, as Microsoft's Windows 365 licensing pages describe it",
    ],
    suits: "Choose it when a large part of your workforce is mobile or shift-based and needs company email, Teams and a few documents on a phone. Microsoft's own guidance describes frontline workers as people who work directly with customers or the public.",
    compare: "Microsoft's smaller frontline sibling, F1, is read-only on the web, while F3 can create and edit files in the web apps and includes a licensed mailbox. For people who need installed desktop apps, look at the business plans through our [Microsoft 365 plans](/microsoft-365) page, or at [Office 365 F3](/products/office-365-f3), which is the Office-only version of the same idea.",
    buying: "Tell us how many frontline and how many desk-based staff you have; mixing plans inside one tenant is common, and we will price the combination on one written quotation.",
  },
  "microsoft-project-plan-1": {
    sourceUrl: "https://learn.microsoft.com/office365/servicedescriptions/project-online-service-description/project-web-service-description",
    checked: "2026-12-11",
    what: "Project Plan 1 is the entry level of Microsoft's project planning subscriptions. Everything happens in a web browser: a team lays out tasks, assigns them and watches progress, with no desktop Project program to install.",
    includes: [
      "Task and project planning with grid, board and timeline views",
      "Dependencies, milestones, goals and custom task fields",
      "Sprints and backlogs for teams that work in short cycles",
      "A people view, templates and Microsoft Teams integration",
      "Power Automate flows that can act on project data",
    ],
    suits: "It suits team members and part-time planners who update tasks and track their own work, and small teams that want a shared plan without paying for the full project-manager tier.",
    compare: "A dedicated project manager who needs the desktop program, critical path and task history should look at the next tier up; the portfolio tier, [Project Plan 5](/products/microsoft-project-plan-5), adds portfolio and capacity planning on top of that. Microsoft has been moving these web features into Planner, so ask us to confirm the current product name when you request a quote.",
    buying: "Send us the number of planners and the number of contributors. Because Microsoft changes the naming and eligibility of its project plans from time to time, we confirm the exact edition before quoting.",
  },
  "microsoft-project-plan-5": {
    sourceUrl: "https://learn.microsoft.com/office365/servicedescriptions/project-online-service-description/microsoft-project-online-service-description",
    checked: "2026-12-11",
    what: "Project Plan 5 is Microsoft's top project subscription, built for organisations that manage many projects as a portfolio instead of one plan at a time. It pairs the desktop Project program with the online project tools and adds the management layer a project office works from.",
    includes: [
      "Everything in the middle tier, Project Plan 3, for project work",
      "Portfolio analysis and prioritisation across projects",
      "Resource capacity planning, to see who is over or under used",
      "Demand management, with request forms and approval workflows",
      "Administration of the Project service: branding, users and settings",
    ],
    suits: "It is aimed at organisations with a project management office, where someone has to decide which projects go ahead, balance people across them and report upwards. A small team tracking a single plan will not use most of it.",
    compare: "Plan 3 lets a user submit resource engagement requests but not review or approve them; Plan 5 adds that, together with the portfolio and capacity tools. Teams that only need web task tracking are better served by [Project Plan 1](/products/microsoft-project-plan-1).",
    buying: "Most buyers need only a few Plan 5 seats for the project office, with cheaper plans for everybody else, so tell us the roles and we will mix the plans on one quotation.",
  },
  "microsoft-teams-rooms-pro": {
    sourceUrl: "https://learn.microsoft.com/microsoftteams/rooms/rooms-licensing",
    checked: "2026-12-11",
    what: "Microsoft Teams Rooms Pro is the licence that goes with a meeting-room system, not with a person. It is attached to the room's own account so that the screen, camera and speakers in a boardroom behave as a Teams meeting device, with extra management for the IT team looking after many rooms.",
    includes: [
      "Intelligent audio and video features in the room, including front row and large gallery views",
      "Dual-screen support and meeting chat",
      "Remote device management, conditional access and device analytics through the Pro management portal",
      "Teams Phone Standard and end-to-end call encryption",
      "Service components such as Intune, Entra ID P1 and Defender for Endpoint Plan 2",
    ],
    suits: "It suits medium and large organisations, and smaller ones with many rooms or demanding requirements. One licence covers one room only, and it can be used for certified room systems as well as Teams Panels.",
    compare: "The Basic room licence is limited to twenty-five licences per tenant and leaves out front row, large galleries, dual-screen support, meeting chat, Teams Phone and the Pro management portal. Pro has no cap on the number of rooms.",
    buying: "Count the rooms rather than the people, and tell us which room hardware you already own; the quotation covers the licences only, with room devices quoted separately if you want them from us.",
  },
  "dynamics-365-finance": {
    sourceUrl: "https://learn.microsoft.com/training/modules/get-started-financial-management-dyn365-finance/3-overview",
    checked: "2026-12-11",
    what: "Dynamics 365 Finance is Microsoft's cloud application for running a company's accounts. It holds the general ledger and connects the sub-ledgers around it, so payables, receivables, cash and budgets all post into the same set of books.",
    includes: [
      "General ledger as the centre, with integrated sub-ledgers",
      "Accounts payable and accounts receivable for supplier and customer invoices and payments",
      "Cash and bank management, including bank statement reconciliation",
      "Budgeting",
      "Charts, key figures and workspaces that show cash flow at a glance",
    ],
    suits: "It is meant for finance teams in larger or growing organisations that have outgrown spreadsheets or a small accounts package and want one controlled system for closing the books and reporting. It is an ERP application, so expect an implementation project alongside the licence.",
    compare: "Within Dynamics 365 it sits next to the project-focused [Dynamics 365 Project Operations](/products/dynamics-365-project-operations), which suits firms that bill for time and projects. The licence is the smaller part of the cost; the partner who configures it matters as much.",
    buying: "Licensing for Dynamics 365 depends on the roles your users play and on any base licences they already hold, so we ask for the user list first and confirm what applies before we price it.",
  },
  "dynamics-365-project-operations": {
    sourceUrl: "https://learn.microsoft.com/dynamics365/project-operations/welcome-to-project-operations",
    checked: "2026-12-11",
    what: "Dynamics 365 Project Operations is the Microsoft application for businesses whose product is projects: consultancies, agencies, engineering and implementation firms. It follows a piece of work from the first quote through delivery to the final invoice, in one system instead of four.",
    includes: [
      "Project sales, with quotes and flexible pricing",
      "Resource management that matches people and skills to projects",
      "Project management built on familiar Microsoft Project capabilities",
      "Time and expense entry, with Teams integration",
      "Project accounting for costs, budgets, invoicing and revenue recognition",
    ],
    suits: "It helps service firms where margins disappear between a sales promise and what the delivery team actually logs. If most of your revenue comes from billable hours or milestones, this keeps sales, staffing and finance looking at the same numbers.",
    compare: "Where [Dynamics 365 Finance](/products/dynamics-365-finance) is the general accounting system, Project Operations puts project work at the centre and can be extended with other Dynamics 365 apps or custom Power Apps. Microsoft describes several deployment styles, so the choice should be made before buying.",
    buying: "Share how your projects are billed and who needs to enter time versus approve it; those roles drive the licence mix, and we will confirm the requirements with you before quoting.",
  },
  "power-apps-premium": {
    sourceUrl: "https://learn.microsoft.com/power-platform/admin/powerapps-flow-licensing-faq#power-apps",
    checked: "2026-12-11",
    what: "Power Apps Premium is the per-person licence for Microsoft's low-code app builder. One person on this licence can build and run as many custom apps as they like, and use Power Pages websites, without a limit on how many.",
    includes: [
      "Licensed per user, not per app",
      "Unlimited custom applications for that user",
      "Access to unlimited Power Pages websites",
      "Covers apps that need a premium licence, such as model-driven apps and premium connectors",
      "It is the renamed Power Apps per-user plan, with no other change according to Microsoft",
    ],
    suits: "Pick it for people who use several business apps every day, for builders who make apps across departments, and for anyone whose apps connect to premium data sources. A person who uses one app occasionally is better off on a cheaper per-app licence.",
    compare: "Microsoft's per-app option covers a single custom app or one Power Pages website for each user, while Premium removes that limit. Microsoft also offers a pay-as-you-go route for occasional use, and says licence checks will become stricter for some app types from 2027.",
    buying: "Tell us how many apps your teams use and by whom; the break-even between per-user and per-app licences depends on that, and we will work it out for you on the quotation.",
  },
  "windows-365-enterprise": {
    sourceUrl: "https://learn.microsoft.com/office365/servicedescriptions/windows-365-service-description/windows-365-service-description",
    checked: "2026-12-11",
    what: "Windows 365 Enterprise gives each user a personal Windows desktop that runs in Microsoft's cloud, called a Cloud PC. The person signs in from a Windows, iOS or Android device and finds their own apps, settings and files exactly as they left them.",
    includes: [
      "A personalised Windows desktop streamed to the user's device",
      "Management through Microsoft Intune, alongside Entra ID and Defender for Endpoint",
      "No limit on the number of users in the organisation",
      "Each user also needs Windows 10 or 11 Enterprise, Intune and Entra ID P1 licences",
      "A separate unattended licence if bots or automation will run on the Cloud PCs",
    ],
    suits: "It works for organisations that have contractors, remote staff or seasonal workers who need a secure, managed desktop quickly, without shipping a laptop or letting company data sit on a personal machine.",
    compare: "Windows 365 Business is built for smaller organisations of up to three hundred users with simpler set-up; Enterprise has no user cap and is managed through Intune. Both are bought per user for a fixed monthly fee, and network costs can add to it.",
    buying: "Tell us how many people need a Cloud PC and what they already hold in Windows and Intune licences; the supporting licences are the part buyers most often miss, and we check them for you.",
  },
};

/** Words in the prose a page will show, links reduced to their label. */
export function depthWords(depth: ProductDepth, name: string): number {
  const text = [depth.what, ...depth.includes, depth.suits, depth.compare, depth.buying, `${name} is sold as`]
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  return text.split(/\s+/).filter(Boolean).length;
}

const KIND: Record<string, string> = {
  SUBSCRIPTION_ANNUAL: "a named-user subscription",
  SUBSCRIPTION_MONTHLY: "a named-user subscription",
  PERPETUAL: "a one-time licence",
  VOLUME: "a volume licence",
  CSP: "a cloud subscription through the Cloud Solution Provider programme",
  OEM: "an OEM licence",
  EDUCATION: "an education licence",
  MAINTENANCE: "a maintenance plan",
};

/** "a 1-year named-user subscription, quoted on request" — licence, term and price exactly as the catalogue holds them. */
export function buyLine(
  variant: { licenceType: string; termMonths: number | null } | undefined,
  priceLabel: string,
): string {
  const kind = (variant && KIND[variant.licenceType]) ?? "a licence";
  const months = variant?.termMonths ?? null;
  const term = months ? (months % 12 === 0 ? `${months / 12}-year ` : `${months}-month `) : "";
  const withTerm = term ? kind.replace(/^an? /, (article) => `${article}${term}`) : kind;
  const price = priceLabel === "price on request" ? "quoted on request" : `listed at ${priceLabel}`;
  return `${withTerm}, ${price}`;
}
