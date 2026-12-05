/**
 * The Delhi / NCR pages written for local searches ("Microsoft partner in Delhi",
 * "Autodesk reseller in Delhi", "Adobe reseller in Delhi").
 *
 * Each is written separately, with its own angle, its own questions and its own
 * products: three near-identical city pages are thin content and hurt more than
 * they help. What they share is facts that are true of the business (the office,
 * the areas served), which the page template adds from site data, not from here.
 *
 * Prices never appear in the copy: the product grid on each page reads them from
 * the catalogue.
 */

export type LocalFaq = { question: string; answer: string };

export type LocalPage = {
  slug: string;
  /** The complete page title, 60 characters or fewer including the site name. */
  title: string;
  /** The meta description, 140 to 154 characters. */
  description: string;
  h1: string;
  /** One line under the H1. */
  subheading: string;
  /** Opening paragraphs, Markdown. Says what the page is for in the first sentence. */
  intro: string;
  /** What is different about buying this brand in Delhi; each becomes an H2. Markdown. */
  sections: Array<{ heading: string; markdown: string }>;
  /** Product slugs shown in the product grid, in order. All must exist in the catalogue. */
  products: string[];
  /** Links to the hub and related guides: label and site path. */
  related: Array<{ href: string; label: string }>;
  /** 4 or 5 questions a buyer in Delhi / NCR would ask. */
  faqs: LocalFaq[];
};

export const LOCAL_PAGES: Record<string, LocalPage> = {
  "microsoft-partner-delhi": {
    slug: "microsoft-partner-delhi",
    title: "Microsoft Partner in Delhi – M365 & Office | TechZoid",
    description:
      "Microsoft 365, Office 2024 and Windows licences for Delhi businesses, with tenant set-up and migration help from a local team. GST invoice on every order.",
    h1: "Microsoft partner in Delhi for Microsoft 365 and Office",
    subheading:
      "Plans, licences and tenant work for Delhi businesses, handled by people you can call or meet.",
    intro: `This page is for Delhi businesses that want to buy Microsoft 365 or Office licences, or sort out a Microsoft tenant that has grown untidy, with a local team behind the purchase. TechZoid is a Microsoft Solutions Partner based in Pitampura.

Most of the offices we speak to fall into one of two groups: a small team starting on Microsoft 365 for the first time, or a company that has run on a mix of old Office installs and a few stray subscriptions for years. Both need the same thing, which is one clear picture of who has what.`,
    sections: [
      {
        heading: "Choosing between Business Basic, Standard and Premium",
        markdown: `The three Microsoft 365 Business plans differ in what is installed on the desk and how much protection comes with it.

**Business Basic** gives you Exchange email, Teams, OneDrive and SharePoint, with Office used through the browser and phone apps. **Business Standard** adds the full desktop versions of Word, Excel, PowerPoint and Outlook. **Business Premium** keeps everything in Standard and adds device management and security tools, which suits firms that hold client data on laptops.

You can mix plans inside one tenant, so a front desk on Basic and a finance team on Standard is a normal arrangement. We will tell you plainly if a cheaper plan covers what you described.`,
      },
      {
        heading: "Subscription or one-time Office",
        markdown: `Not every office wants a monthly subscription. Office 2024 is bought once and stays on that computer, with no email hosting, Teams or cloud storage included. It suits a standalone PC or a shop-floor machine that only needs Word and Excel.

Office LTSC Professional Plus 2024 is the volume edition for organisations that deploy to many machines and want a fixed version without feature changes. Office Home and Business 2024 is the single-PC edition for one person.

If you are unsure, tell us how many people share files and whether they need email on their phones. That usually settles it in one conversation.`,
      },
      {
        heading: "Moving to or tidying your tenant",
        markdown: `A move to Microsoft 365 is mostly about mailboxes, files and sign-in. We can set up the tenant, add your domain, create users, and move mail from your existing provider, either from our desk over a remote session or at your office.

For businesses already on Microsoft 365, the common job is housekeeping: licences assigned to people who left, two admins nobody remembers appointing, and a mix of plans bought at different times. We review what is assigned, remove what is unused and write down who administers what.

Windows 11 Pro upgrades and Windows Server licences can be quoted in the same request.`,
      },
      {
        heading: "What a Delhi team does for you after the sale",
        markdown: `Licensing questions rarely arrive at a convenient moment. A new joiner needs a mailbox by Monday, a renewal date has slipped past, or an auditor wants the invoices for every seat.

With a Delhi team you reach a named person by phone, add users the same day you ask, and get a GST invoice with claimable input credit for every order. We handle renewals so they do not lapse unnoticed, and we can raise orders against your purchase order. Licences are delivered digitally, so nothing waits on a courier.`,
      },
      {
        heading: "Getting a Microsoft quote and getting set up",
        markdown: `Send us the number of users, the plan you have in mind (or what each person does, if you are not sure) and whether you are starting fresh or moving from something. We reply with a written quote, and same-day quotes are available on request.

After you confirm, we deliver the licences digitally and can set up the tenant remotely or come to your office in Delhi or the wider NCR. You can use the enquiry form or phone +91 97114 92098, whichever is quicker for you.`,
      },
    ],
    products: [
      "microsoft-365-business-basic",
      "microsoft-365-business-standard",
      "microsoft-365-business-premium",
      "microsoft-office-ltsc-professional-plus-2024",
      "microsoft-office-home-and-business-2024",
      "windows-11-pro-upgrade",
    ],
    related: [
      { href: "/microsoft", label: "All Microsoft products" },
      { href: "/microsoft-licensing", label: "Microsoft licensing guide" },
      {
        href: "/blog/microsoft-365-business-basic-vs-standard-vs-premium",
        label: "Business Basic vs Standard vs Premium",
      },
      {
        href: "/blog/how-to-buy-genuine-microsoft-licences-in-india",
        label: "How to buy genuine Microsoft licences in India",
      },
    ],
    faqs: [
      {
        question: "Which Microsoft 365 plan should a small Delhi office start with?",
        answer:
          "If people mainly use email, Teams and files, Business Basic is enough. If they need desktop Word, Excel and Outlook, choose Business Standard. Choose Business Premium when you also want device management and security tools for laptops that hold client data.",
      },
      {
        question: "Can I get a GST invoice with input credit on Microsoft 365?",
        answer:
          "Yes. Every order is invoiced by TechZoid Technologies Private Limited with GST, and the input credit is claimable by a registered business. Send us your GSTIN with the enquiry so it appears on the invoice.",
      },
      {
        question: "Can you move our email from another provider to Microsoft 365?",
        answer:
          "Yes. We set up the tenant, add your domain and move mailboxes, remotely or at your office. Tell us your current email provider and the number of mailboxes when you ask for the quote.",
      },
      {
        question: "Is Office 2024 a better buy than a Microsoft 365 subscription?",
        answer:
          "It depends on the machine. Office 2024 is a one-time purchase for one version, with no email hosting or cloud storage. A subscription suits people who work across devices and need mailboxes, Teams and OneDrive.",
      },
      {
        question: "Can you tidy an existing Microsoft 365 tenant we did not set up?",
        answer:
          "Yes. We review which licences are assigned, remove those not in use and list who holds admin rights. You get a short written summary of what we found and what we changed.",
      },
    ],
  },

  "autodesk-reseller-delhi": {
    slug: "autodesk-reseller-delhi",
    title: "Autodesk Reseller in Delhi – Partner Locator | TechZoid",
    description:
      "Autodesk reseller in Delhi NCR for AutoCAD, Revit, Civil 3D and AEC Collection. Written quotes, renewals, GST invoice on every order. Get a quote today.",
    h1: "Autodesk reseller in Delhi for AutoCAD, Revit and Civil 3D",
    subheading:
      "Named-user subscriptions and renewals for architecture, engineering and drafting offices in Delhi NCR.",
    intro: `This page is for architects, engineers and drafting offices in Delhi NCR who need AutoCAD, Revit or Civil 3D subscriptions and would like to deal with an Autodesk reseller they can phone. If you are searching for an AutoCAD dealer in Delhi, this is where to start a quote.

Design offices usually buy in small batches: two seats for a new project, a renewal for the senior team, a Revit seat for the one person moving into BIM. We are used to that pattern and quote it as it comes.`,
    sections: [
      {
        heading: "Which Autodesk product fits which office",
        markdown: `**AutoCAD** is the drafting tool most offices already use, with 2D and 3D work in DWG. **AutoCAD LT** covers 2D drafting and detailing at a lower tier, without the 3D modelling and customisation of the full product. **Revit** is for building information modelling, where plans, sections and schedules come from one model. **Civil 3D** serves road, site and land-development work.

The **AEC Collection** bundles several of these for firms that use more than one. Fusion suits product and mechanical design instead. Tell us what your people draw and we will match seats to tasks.`,
      },
      {
        heading: "Named users, renewals and mixed seats",
        markdown: `Autodesk subscriptions are assigned to named users, not to machines. Each person signs in with their own account, and the subscription follows them if they change computers.

That makes renewals the main admin job. We track renewal dates for you, so a seat does not lapse in the middle of a submission. It also makes mixing possible: full AutoCAD for the people who model in 3D, LT for those who only produce 2D sheets, and Revit for the BIM team. When someone leaves, the seat can be reassigned to their replacement through the account, rather than buying again.`,
      },
      {
        heading: "Keeping DWG and BIM work moving",
        markdown: `Drawings travel between consultants, so file compatibility matters more than any feature list. DWG files open across AutoCAD and AutoCAD LT, which is why many offices keep LT on secondary desks without breaking the exchange of drawings.

For firms moving from drafting to BIM, the usual path is one or two Revit seats on a live project before the rest of the team follows. We can talk through that staging, quote seats in steps, and point you to our comparison of Revit and AutoCAD before you commit.`,
      },
      {
        heading: "When a seat fails before a deadline",
        markdown: `When a licence will not activate the night before a deadline, you want someone who knows your account and answers the phone. We are a short call away, we help sort out sign-in and assignment problems as an Autodesk reseller who knows your account, and we keep your renewal dates on file.

Orders come with a GST invoice that carries claimable input credit, which suits partnerships and companies alike. We can raise orders against a purchase order, and licences are delivered digitally, so a new hire is not waiting for a box.`,
      },
      {
        heading: "Getting an Autodesk quote and getting seats set up",
        markdown: `Send us the products you need, how many named users, and whether this is a new purchase or a renewal. Same-day quotes are available on request, in writing and with each product listed separately.

Installation and account set-up can be done remotely, or we can visit your studio or site office in Delhi or the NCR. Use the enquiry form, or call +91 97114 92098 and speak to someone directly.`,
      },
    ],
    products: [
      "autocad",
      "autocad-lt",
      "revit",
      "autodesk-civil-3d",
      "aec-collection",
      "fusion-360",
    ],
    related: [
      { href: "/autodesk", label: "All Autodesk products" },
      { href: "/autodesk-licensing", label: "Autodesk licensing guide" },
      { href: "/blog/autocad-vs-autocad-lt", label: "AutoCAD vs AutoCAD LT" },
      { href: "/blog/revit-vs-autocad", label: "Revit vs AutoCAD" },
    ],
    faqs: [
      {
        question: "How do I find an Autodesk reseller or partner near me in Delhi?",
        answer:
          "Autodesk lists its partners on its own website, and any reseller can confirm its authorisation on request. TechZoid is an Autodesk reseller serving Delhi NCR, with quotations, renewals and a GST invoice by phone and email. Send us your requirement for a quote.",
      },
      {
        question: "Is AutoCAD LT enough for our drafting team?",
        answer:
          "If the team only produces 2D drawings and details, usually yes. If anyone needs 3D modelling, customisation or the specialised toolsets, they need full AutoCAD. Many offices run a mix of both.",
      },
      {
        question: "Can a licence be moved to another person when a colleague leaves?",
        answer:
          "Yes. Autodesk seats are tied to a named user account, and the subscription administrator can reassign a seat to another person. We can help you do that if you are unsure how.",
      },
      {
        question: "Do you remind us before our Autodesk renewal date?",
        answer:
          "Yes. We keep the renewal dates for subscriptions bought through us and contact you ahead of expiry with a renewal quote. You do not have to remember the date.",
      },
      {
        question: "Can you quote AutoCAD, Revit and Civil 3D together on one invoice?",
        answer:
          "Yes. Send the list with the number of users for each product and we will put them on one quotation. Each order is invoiced with GST, with input credit claimable.",
      },
    ],
  },

  "adobe-reseller-delhi": {
    slug: "adobe-reseller-delhi",
    title: "Adobe Reseller in Delhi – Creative Cloud | TechZoid",
    description:
      "Creative Cloud for Teams, Acrobat Pro and Photoshop for Delhi NCR agencies and print teams. Admin-console set-up and a GST invoice on every order.",
    h1: "Adobe reseller in Delhi for Creative Cloud and Acrobat",
    subheading:
      "Team licences for agencies, publishers and marketing departments, with seats you can assign and reassign.",
    intro: `This page is for agencies, publishers, print houses and marketing teams in Delhi NCR who want to buy Adobe Creative Cloud for Teams or Acrobat Pro from an Adobe Certified Reseller they can reach by phone. It explains which licence suits which kind of team, and how a quote works.

Creative teams change often: a freelancer joins for a campaign, a designer moves to video, a client asks for editable PDFs. Licences that can be moved between people, and one place to see who has what, make that far less painful.`,
    sections: [
      {
        heading: "Teams licences and the admin console",
        markdown: `Adobe's Teams plans are managed from the Admin Console. One person in your business acts as the administrator, adds users by email, and assigns each of them a product. When a designer leaves, the administrator removes the seat and gives it to the next person.

That is the main difference from a personal subscription, which stays with one individual. It also means invoices, renewals and seat counts sit under a single company account, which is what accounts teams and auditors prefer to see.`,
      },
      {
        heading: "All Apps or a single app",
        markdown: `The **All Apps** plan gives a person the full Creative Cloud set, including Photoshop, Illustrator, InDesign, Premiere Pro and Acrobat. It fits designers who move between tools in a single day.

A single-app plan fits focused roles: **Photoshop** for retouching, **Illustrator** for logos and vector artwork, **Premiere Pro** for video editing, **Acrobat Pro** for the people who only create, edit and sign PDFs. Many agencies end up with a few All Apps seats and several single-app ones, and that is a sensible split.`,
      },
      {
        heading: "Who this product set fits",
        markdown: `Print and publishing teams lean on Illustrator, InDesign and Acrobat, where PDF output has to be exact for the press. Marketing departments often need Photoshop and Premiere Pro for campaign assets, plus Acrobat Pro for brochures and approvals.

Small agencies tend to start with All Apps for two or three seniors and single apps for the rest. Offices outside creative work, such as legal or finance teams, often need only Acrobat Pro for editing and combining documents. If your mix is unusual, describe the roles and we will suggest seats.`,
      },
      {
        heading: "Keeping creative seats working",
        markdown: `A design team stops when a seat will not sign in. We help with assignment, reassignment and account questions, and we keep your renewal dates so the Admin Console does not surprise you.

Every order comes with a GST invoice, and input credit can be claimed. We can raise orders against a purchase order, and licences are delivered digitally. When a new freelancer arrives on Monday, adding a seat is a phone call away rather than a ticket in a queue.`,
      },
      {
        heading: "Getting an Adobe quote and getting the admin console set up",
        markdown: `Tell us the roles on your team, which apps each needs, and whether you are buying fresh or renewing. We reply with a written quotation, and same-day quotes are available on request.

Once you confirm, we can help set up the Admin Console, add your users and assign products, remotely or at your office in Delhi or the NCR. The enquiry form works, and so does a call to +91 97114 92098.`,
      },
    ],
    products: [
      "adobe-creative-cloud-all-apps-teams",
      "adobe-acrobat-pro-teams",
      "adobe-illustrator-teams",
      "adobe-photoshop-teams",
      "adobe-premiere-pro-teams",
    ],
    related: [
      { href: "/adobe", label: "All Adobe products" },
      { href: "/adobe-creative-cloud", label: "Adobe Creative Cloud" },
      { href: "/adobe-acrobat-pro", label: "Adobe Acrobat Pro" },
      {
        href: "/blog/adobe-vip-versus-vip-marketplace",
        label: "Adobe VIP versus VIP Marketplace",
      },
    ],
    faqs: [
      {
        question: "Is Creative Cloud for Teams different from a personal plan?",
        answer:
          "Yes. A Teams plan is managed by an administrator who assigns and reassigns seats, and the account and invoices belong to the company. A personal plan belongs to one individual.",
      },
      {
        question: "Should our designers get All Apps or just Photoshop and Illustrator?",
        answer:
          "If a designer regularly uses three or more Adobe tools, All Apps usually makes sense. If someone lives in one tool, a single-app plan is usually the better fit. We can mix both in one order.",
      },
      {
        question: "Can we move an Adobe seat to a new team member?",
        answer:
          "Yes. The administrator removes the user in the Admin Console and assigns the seat to someone else. If you have not done it before, we can walk you through it.",
      },
      {
        question: "Do we need Acrobat Pro if we already have Creative Cloud All Apps?",
        answer:
          "No. All Apps already includes Acrobat. A separate Acrobat Pro plan makes sense for staff who only work with PDFs and do not need the creative tools.",
      },
      {
        question: "Can you invoice an Adobe Teams order against our purchase order?",
        answer:
          "Yes. Send us the purchase order and we will issue a proforma invoice against it. The final invoice carries GST with input credit claimable.",
      },
    ],
  },
};

/** The cities every local page names, in the order they are listed. Facts about the business, not copy. */
export const LOCAL_AREAS = ["Delhi", "Noida", "Gurugram", "Faridabad", "Ghaziabad"] as const;

/** When the local pages were last revised: shown on them and used as their sitemap lastmod. */
export const LOCAL_PAGES_UPDATED = "2026-12-04";

export const LOCAL_PAGE_ROUTES = ["/microsoft-partner-delhi", "/autodesk-reseller-delhi", "/adobe-reseller-delhi"];
