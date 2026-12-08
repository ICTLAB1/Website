import type { Answer } from "./answers";

/**
 * The plain answer at the top of each guide that did not have one (8 December 2026).
 *
 * Search Console lists the guides as "crawled, currently not indexed", and the first thing each
 * showed was a one-line teaser, not the answer. These state the answer first. Each was written
 * from the guide's own text only, with no price in it: a figure that changes belongs in a
 * `{{price:…}}` token, and a structural answer needs none. No partner level is claimed.
 */
export const GUIDE_ANSWERS: Record<string, Answer> = {
  "/blog/hidden-cost-of-unused-software-licences": {
    brand: "multi",
    answer:
      "Unused licences are usually recovered by reconciling three lists: what you own, what is assigned and what is actually used. Waste builds up from leavers whose seats stay assigned, edition drift, duplicate departmental purchases and renewals at last year's count. Keep it recovered by making licence release an owned step in the leaver process and by keeping a renewal calendar with a review window.",
    qas: [],
  },
  "/blog/adobe-creative-cloud-for-enterprise": {
    brand: "multi",
    answer:
      "Choose Creative Cloud for Teams for a small studio with low turnover and files on its own server. Choose Enterprise when you need federated sign-in through your own directory, organisation-owned assets that stay when a seat is reclaimed, or managed deployment with version pinning. The deciding factors are administration, not seat count: whether you run a directory, where project files live and how often people join or leave.",
    qas: [],
  },
  "/blog/what-to-check-before-a-software-renewal": {
    brand: "multi",
    answer:
      "Before a renewal, check five things: seat count against current headcount, assigned seats against usage over ninety days, edition against what each role needs, term against how stable headcount is, and overlap with other tools. Set a review reminder sixty to ninety days ahead of each renewal date, so there is time to reclaim seats and get a revised quotation.",
    qas: [],
  },
  "/blog/microsoft-365-business-premium-security-you-already-own": {
    brand: "multi",
    answer:
      "Business Premium already includes security features that many tenants leave unconfigured, so improving security does not need a new purchase. Start with conditional access requiring multi-factor authentication for all users, with a break-glass account excluded. Then configure Intune device compliance, Defender for Office 365 policies and sensitivity labels, in that order, which reflects risk reduced per unit of effort.",
    qas: [],
  },
  "/blog/planning-a-cloud-migration-that-does-not-cost-more": {
    brand: "multi",
    answer:
      "Avoid a cloud migration that costs more by planning in a set order: measure current consumption, model cost on the measured figures, build governance before workloads move, migrate, right-size against observed load, then commit once the baseline is real. Overruns usually come from sizing to the old specification, running non-production systems continuously, no commitment on steady load, unreviewed storage tiers and nobody owning the bill.",
    qas: [],
  },
  "/blog/zoho-pricing-in-india-how-it-works": {
    brand: "multi",
    answer:
      "Zoho has no single price. Cost depends on which apps you buy, how many users each has, the edition, the billing term, GST, add-ons and region. You can buy single apps per user, Zoho One per employee across the organisation, or Zoho One per named user for a chosen group. Compare by pricing both routes on the same term and GST basis, and add implementation as its own line.",
    qas: [],
  },
  "/blog/common-software-licensing-mistakes": {
    brand: "multi",
    answer:
      "The costly licensing mistakes are routine: licensing everybody identically, renewing without checking usage, letting subscriptions lapse, treating a product key as proof of licence, buying cheap keys, leaving out CALs and add-ons, sharing named-user licences, assuming academic eligibility, invoicing the wrong entity and committing for three years at peak headcount. Most come from one decision that was never revisited, so reconcile installations, usage and people annually.",
    qas: [],
  },
  "/blog/windows-11-pro-versus-enterprise-for-business": {
    brand: "multi",
    answer:
      "Most businesses under a couple of hundred staff with a conventional laptop fleet do not need Windows 11 Enterprise. Enterprise is an upgrade right on top of a device already licensed for Pro, not a standalone licence for a bare machine, so you pay for both. Check first whether your Microsoft 365 plan already carries Enterprise upgrade rights, since buying it again is waste.",
    qas: [],
  },
  "/blog/revit-vs-autocad": {
    brand: "multi",
    answer:
      "Choose Revit if your deliverable is a coordinated building design, and AutoCAD if it is a drawing. Revit builds one BIM model from which plans, sections, schedules and quantities update together, while AutoCAD is flexible drafting that exchanges DWG files widely. If one person needs both, price the AEC Collection before buying two subscriptions. Moving to Revit also needs templates, training and stronger hardware.",
    qas: [],
  },
  "/blog/autocad-vs-autocad-lt": {
    brand: "multi",
    answer:
      "Buy AutoCAD LT if the work is 2D drafting and documentation. Buy full AutoCAD if you need 3D modelling, the seven industry toolsets or customisation and automation. Decide per named user, not per firm, because seats can be mixed, for example LT for drafters and full AutoCAD for senior designers. Buying LT for someone who later needs 3D means paying for a second subscription.",
    qas: [],
  },
  "/blog/top-10-cloud-computing-services-india": {
    brand: "multi",
    answer:
      "There is no measured ranking here: the guide is a use-case-led list of ten cloud services, grouped by the job each does. Pick the job first, such as infrastructure, staff productivity, business applications or backup, then compare two or three candidates on cost, support and compliance. For Indian businesses, also confirm data residency regions and any sector rules, writing the region into the contract.",
    qas: [],
  },
  "/blog/microsoft-365-business-standard-price-in-india": {
    brand: "multi",
    answer:
      "Microsoft 365 Business Standard can be bought three ways: monthly commitment billed monthly, annual commitment billed monthly, or annual commitment billed yearly. The choice depends on how stable your headcount is. A team whose numbers change every quarter should stay monthly for the flexibility, while an annual commitment suits stable seat counts. Budget on the pre-GST figure, since GST is creditable for a registered business.",
    qas: [],
  },
  "/blog/microsoft-365-basic-vs-business-basic-vs-personal-vs-family": {
    brand: "multi",
    answer:
      "Decide first whether the purchase is for home or for a company. Microsoft 365 Basic, Personal and Family are home plans and must not be used by a company. Companies need a Business plan: Business Basic for web and mobile apps only, Business Standard or Premium for installed desktop apps. Business plans are licensed per user, include email on your own domain, and are capped at 300 users in total.",
    qas: [],
  },
  "/blog/csp-vs-enterprise-agreement-which-microsoft-licensing-model": {
    brand: "multi",
    answer:
      "Choose CSP below roughly 250 seats, model both between 250 and 500, and expect an Enterprise Agreement to win above 500 if the baseline count is accurate. CSP subscriptions are typically annual with seats addable at any time, while an agreement commits you for three years. CSP is also billed in local currency on a normal invoice. Compare the full three-year term, not year one.",
    qas: [],
  },
  "/blog/windows-server-2025-licensing-explained": {
    brand: "multi",
    answer:
      "Windows Server 2025 is licensed by physical cores, with a minimum of eight per processor and sixteen per server, plus a Client Access Licence for each user or device that connects. Standard covers two virtual machines per fully licensed server and Datacenter covers an unlimited number, so the edition choice is a count of virtual machines. Remote Desktop Services needs its own additional CAL.",
    qas: [],
  },
  "/blog/windows-server-2025-core-licence-price-in-india": {
    brand: "multi",
    answer:
      "Windows Server 2025 is priced per physical core, sold in 2-core packs, so the cost depends on how many packs a server needs. Every processor needs at least eight core licences and every server at least sixteen, even if it has fewer cores. Standard suits lightly virtualised hosts. Datacenter costs more but covers unlimited virtual machines, where Standard covers two. CALs are bought separately.",
    qas: [],
  },
  "/blog/microsoft-365-business-standard-vs-business-premium": {
    brand: "multi",
    answer:
      "Choose Business Premium if you need device management and stronger security, and Business Standard if you do not. The Office applications are identical in both. Premium adds Intune, Entra ID P1, Defender for Business and Azure Information Protection. Licences are assigned per user, so you can mix plans. Both plans have a 300-seat maximum and no minimum.",
    qas: [],
  },
  "/blog/microsoft-365-e3-vs-e5-for-indian-businesses": {
    brand: "multi",
    answer:
      "E5 is worth buying only if you need its extra security, compliance and investigation tooling and have people to use it. E3 and E5 share the same Office applications. E5 adds Entra ID P2, Defender for Office 365 with full Defender XDR, and advanced Purview features such as Audit (Premium). Licences are per user, so you can mix E3 and E5 in one tenant.",
    qas: [],
  },
  "/blog/how-to-buy-genuine-microsoft-licences-in-india": {
    brand: "multi",
    answer:
      "Buy Microsoft licences through a channel you can name and keep the paperwork that proves it. For Microsoft 365 and Azure, use a Cloud Solution Provider partner who provisions the subscription into your own tenant. For perpetual products such as Office LTSC or Windows Server, use a volume-licensing reseller. Keys sold far below the usual price are almost always volume, OEM, regional or academic keys not licensed to you.",
    qas: [],
  },
  "/blog/microsoft-365-copilot-licensing-in-india": {
    brand: "multi",
    answer:
      "Microsoft 365 Copilot is a per-user add-on that needs a qualifying Microsoft 365 base plan, assigned to named users and not shared. Before buying, fix your SharePoint sharing and permissions, because Copilot surfaces whatever a user can already reach. Keep content in Microsoft 365, and start with the people whose work is document- or meeting-heavy, on the shortest term available.",
    qas: [],
  },
  "/blog/how-government-departments-procure-genuine-software": {
    brand: "multi",
    answer:
      "Most central and state departments buy standard software through the Government e-Marketplace, and use a competitive route when the value passes the thresholds in the General Financial Rules and their own delegation of powers. State the requirement, licence basis and term rather than a brand name so bids can be compared. Afterwards, hold the invoice, purchase order, acceptance record and proof of licence.",
    qas: [],
  },
  "/blog/best-video-editing-software-for-business-india": {
    brand: "multi",
    answer:
      "No single video editing software suits every business, so choose by the role of each person. Premiere Pro is where most companies start for editing. Motion designers add After Effects, sound work needs Audition, and generalists who use around four applications are usually cheaper on Creative Cloud All Apps. Adobe sells business seats to named users, and your computers must meet each application's system requirements.",
    qas: [],
  },
  "/blog/windows-10-end-of-support-upgrade-to-windows-11-pro-india": {
    brand: "multi",
    answer:
      "Move supported computers to Windows 11 Pro and replace those that cannot run it, because Windows 10 reached end of support on 14 October 2025 and no longer gets regular security updates. Check each machine against Microsoft's requirements, including TPM 2.0. The Pro upgrade licence is bought per device as a one-time licence. Pilot, back up and roll out in waves.",
    qas: [],
  },
  "/blog/secure-business-email-providers-india": {
    brand: "multi",
    answer:
      "No provider is most secure for every business; it depends on the threat. Against phished passwords and spoofed invoices, pick the provider whose admin controls you will switch on, such as enforced MFA, SPF, DKIM and DMARC, and forwarding blocks. If the provider's own access to data is the worry, Proton's zero-access encryption helps but gives up features. Ask each provider in writing where data sits.",
    qas: [],
  },
  "/blog/microsoft-365-business-premium-price-in-india": {
    brand: "multi",
    answer:
      "Business Premium has no true month-to-month plan. Both ways to buy it commit you for a year, so the only choice is how you pay. Billing yearly on one invoice is cheaper than billing monthly for the identical twelve-month commitment, with no flexibility lost. Choose monthly billing only if you prefer to spread the cost, not because you hope to cancel early.",
    qas: [],
  },
  "/blog/what-is-cad-software-types-and-uses-india": {
    brand: "multi",
    answer:
      "CAD is computer aided design software used to draw, model and document things before they are built or made. There are three types: 2D drafting, such as AutoCAD and AutoCAD LT; 3D modelling, such as Fusion; and BIM, such as Revit. Choose by what you deliver: drawings, building models or products. Most professional CAD is a subscription licensed to a named user.",
    qas: [],
  },
  "/blog/autodesk-named-user-licensing-what-changed": {
    brand: "multi",
    answer:
      "Autodesk named-user licensing means every person who opens the software needs their own seat, because seats can no longer be pooled or shared. Occasional users are the biggest cost change, since they now need a full seat. Seats can be unassigned and given to someone else, so review who actually opens each application and reclaim unused ones first.",
    qas: [],
  },
  "/blog/gst-input-credit-on-software-purchases": {
    brand: "multi",
    answer:
      "Registered businesses can generally claim input tax credit on GST paid for software, provided the tax invoice is correct. It must show your GSTIN, registered legal name and address, the supplier's GSTIN, the HSN or SAC code and the right CGST, SGST or IGST split. Give your GSTIN and legal name in writing at enquiry, and check the first invoice. This is general information, not tax advice.",
    qas: [],
  },
  "/blog/windows-11-pro-upgrade-licence-price-in-india": {
    brand: "multi",
    answer:
      "The Windows 11 Pro upgrade licence is a one-time, perpetual purchase, licensed per device, that moves a device already running Windows 11 Home to Pro. It changes the edition in place, keeps the existing activation and needs no reinstall. A full Windows 11 Pro licence is a different product, quoted on request. GST is invoiced separately and is creditable for a registered business.",
    qas: [],
  },
  "/blog/what-is-a-digital-licence": {
    brand: "multi",
    answer:
      "A digital licence is the right to run software recorded against an account or a device, not a product key you type in. Account-tied licences, such as Microsoft 365 subscriptions, follow the person who signs in. Device-tied ones, such as pre-installed operating systems, usually stay with that machine. Neither proves ownership; your invoice, agreement number and portal access do.",
    qas: [],
  },
  "/blog/what-a-microsoft-csp-reseller-does-and-how-to-choose-one": {
    brand: "multi",
    answer:
      "A Microsoft CSP reseller sells you Microsoft subscriptions, invoices you in rupees with GST and gives first-line support on licensing and billing. The tenant, data and domain stay yours. Before buying, check that the subscription sits in your own tenant, what admin access the reseller keeps, the Microsoft Partner ID, and that quotes match on term, billing and seats.",
    qas: [],
  },
  "/blog/autodesk-aec-collection-explained": {
    brand: "multi",
    answer:
      "The Autodesk AEC Collection is worth buying for people who use two or more of its products, because it costs less than two of them bought separately. It suits multi-discipline practices and anyone doing clash detection. Single-product users should buy that product, and occasional users may do better on Flex. It is named-user, on one-year or three-year terms.",
    qas: [],
  },
  "/blog/autodesk-flex-versus-named-user-subscriptions": {
    brand: "multi",
    answer:
      "Flex beats a named-user subscription for occasional users and loses for daily or weekly users. Flex is pre-paid tokens drawn down per day of use, so the decision is arithmetic: token cost per day, times days of use per year, against the annual subscription for that product. Use Autodesk's usage reports for real days, and watch token expiry.",
    qas: [],
  },
  "/blog/preparing-for-a-software-licence-audit": {
    brand: "multi",
    answer:
      "Prepare for a software licence audit by reconciling what is installed against what you can prove you own, product by product and licence type by licence type, before anyone asks. Close any shortfall yourself and keep one register of invoices, agreement numbers, terms and assignments. An audit asks you to show proof, so paperwork matters as much as the licences.",
    qas: [],
  },
  "/blog/microsoft-365-versus-google-workspace-for-indian-smes": {
    brand: "multi",
    answer:
      "Choose Microsoft 365 if customers or regulators send prescribed Office formats, Excel work is central, or you need device management and already run Windows. Choose Google Workspace if nobody does heavy document work, there is no dedicated IT and the team knows Google tools. Do not run both, and do not decide on per-seat price alone.",
    qas: [],
  },
  "/blog/top-firewall-brands-india-fortinet-sophos-sonicwall-cisco": {
    brand: "multi",
    answer:
      "No single firewall brand is best; the choice depends on who will manage it, what it must inspect and how you pay over five years. Fortinet suits branches and teams with network staff, Sophos suits lean IT teams, SonicWall suits SMEs and branch offices, and Cisco suits estates already on Cisco. Compare which security subscriptions each bundle includes.",
    qas: [],
  },
  "/blog/zoho-mail-price-plans-and-setup-india": {
    brand: "multi",
    answer:
      "Zoho Mail is business email on your own domain, licensed per user and quoted before GST. Your total depends on the number of mailboxes, the plan tier and GST. Setup has five stages: confirm the domain, verify it with Zoho, create mailboxes, move existing mail, then switch the MX records. If you also need office tools, compare Zoho Workplace.",
    qas: [],
  },
  "/blog/how-to-choose-business-firewall-hardware-india": {
    brand: "multi",
    answer:
      "Size a business firewall by the number of users and devices, your internet speed with security features switched on, the sites and VPN users it must serve, and whether you need a high-availability pair. Then ask for a quotation stating hardware, subscription bundle, support level and term for each model, and compare on the same bundle and term.",
    qas: [],
  },
  "/blog/adobe-creative-cloud-subscription-plans-for-business-india": {
    brand: "multi",
    answer:
      "Businesses buy Adobe Creative Cloud as named-user seats: All Apps, Single App, or Enterprise quoted on request. Count applications per person, not people. A single-app seat suits one-tool roles, and at around four applications All Apps usually costs less than separate seats. A mix is often cheapest. Seats are reassignable by an administrator and come with a GST invoice.",
    qas: [],
  },
  "/blog/microsoft-365-licensing-guide-for-indian-businesses": {
    brand: "multi",
    answer:
      "Choose a Microsoft 365 plan by working through five decisions: the plan family (Business plans are capped at 300 seats combined, Enterprise has no cap, Frontline suits shared-device staff), who needs desktop applications, how much security, what is licensed separately, and term and billing. Send headcount by role rather than a seat total, and confirm the invoicing entity and GSTIN before provisioning.",
    qas: [],
  },
  "/blog/perpetual-versus-subscription-software-licensing": {
    brand: "multi",
    answer:
      "Compare total cost over the period you will actually use the software, including the upgrade you will really buy, rather than capital against operating expenditure. Subscription suits organisations that upgrade often or whose headcount changes. Perpetual suits those who keep a release for five years or never upgrade, where it is offered. Where it is not offered, choose the subscription term and edition.",
    qas: [],
  },
  "/blog/autocad-subscription-price-in-india": {
    brand: "multi",
    answer:
      "AutoCAD is sold as a named-user subscription, not a one-time purchase, and for a seat you expect to keep, the annual term is the whole decision. If you will still need the seat in twelve months, buy the annual subscription, which includes the industry toolsets. AutoCAD LT is a separate 2D subscription. Monthly and multi-year terms are not listed, so ask for a quotation, which is invoiced with GST.",
    qas: [],
  },
  "/blog/microsoft-office-ltsc-2024-vs-microsoft-365": {
    brand: "multi",
    answer:
      "For a normal office where people use email, Teams and shared files, Microsoft 365 Business Standard is the better choice. Office LTSC Professional Plus 2024 is a one-time licence per device with no cloud services and no feature updates, and it exists for fixed, offline or validated machines. Many manufacturing and engineering firms use Microsoft 365 for people and LTSC for a few fixed-function machines.",
    qas: [],
  },
  "/blog/autocad-subscription-versus-the-alternatives": {
    brand: "multi",
    answer:
      "Choose by how many days each person actually uses AutoCAD. A named-user subscription suits people who use it most weeks, Flex tokens suit occasional users, and a collection suits people who use AutoCAD alongside Revit or Inventor. Check what happens to any existing LT licences at renewal. Pull twelve months of Autodesk admin usage data first, because the usual result is reassigning seats.",
    qas: [],
  },
  "/blog/adobe-creative-cloud-price-in-india": {
    brand: "multi",
    answer:
      "A business Creative Cloud cost has no single figure, because plan type, All Apps versus single app, term and programme all move it. Use Teams rather than Individual plans, audit by name who needs All Apps and who needs only one or two applications, and treat Acrobat as a separate decision. Send those answers rather than a seat total, which would produce an All Apps quote.",
    qas: [],
  },
  "/blog/adobe-vip-versus-vip-marketplace": {
    brand: "multi",
    answer:
      "Adobe VIP and VIP Marketplace are the same programme with the same licences, so the decision is who does the work. Choose direct VIP if you have administrative capacity, want an unmediated Adobe relationship and will review usage before each renewal. Choose Marketplace if you want one supplier invoice with GST handled locally and a partner watching the renewal calendar. You keep the admin console either way.",
    qas: [],
  },
  "/blog/what-is-business-email-hosting-india": {
    brand: "multi",
    answer:
      "Business email hosting means a provider runs your mail servers and you pay per mailbox, with addresses on your own domain. For most Indian companies the choice is Microsoft 365, Google Workspace or Zoho Mail. Choose by how people work: desktop Office suits Microsoft 365, browser collaboration suits Google Workspace, and reliable mail at lower cost suits Zoho Mail. Set up SPF, DKIM and DMARC on day one.",
    qas: [],
  },
  "/blog/microsoft-365-business-basic-vs-standard-vs-premium": {
    brand: "multi",
    answer:
      "All three plans share Exchange email, Teams, SharePoint and 1 TB of OneDrive per user. The differences are installed desktop Office apps, which Basic lacks, and the security and device management layer, which only Premium has. Pick the lowest plan that covers what each person does, and mix plans within one tenant. All Business plans together are capped at 300 seats.",
    qas: [],
  },
  "/blog/microsoft-365-business-basic-price-in-india": {
    brand: "multi",
    answer:
      "Microsoft 365 Business Basic includes the web and mobile versions of the Office apps (Word, Excel and PowerPoint), business email on your own domain, Microsoft Teams and 1 TB of OneDrive storage per user. It does not include the desktop apps, so it suits teams that work in a browser or on a phone and mainly need email, meetings and file storage; if people need the desktop apps, look at Business Standard. It is for organisations of up to 300 users. In India it costs {{annual:microsoft-365-business-basic}}, excluding GST, on an annual commitment billed yearly. With 18% GST that is {{gst:microsoft-365-business-basic}} per user per year. GST is invoiced separately and is creditable for a registered business.",
    qas: [],
  },
  "/blog/best-cad-software-india": {
    brand: "multi",
    answer:
      "No single CAD/CAM package suits every business, so choose by layer: 2D drafting, 3D modelling and CAM. Pure 2D work suits AutoCAD LT, while 3D or industry toolsets suit AutoCAD. Inventor and Fusion cover 3D mechanical and CNC work, and Revit and Civil 3D cover buildings and infrastructure. Give each person the lightest product that does the job, and test any CAM supplier's post-processors and simulation on your own part.",
    qas: [],
  },
  "/blog/maya-vs-3ds-max-which-autodesk-tool-to-buy": {
    brand: "multi",
    answer:
      "It depends on the work. Buy Maya for character animation and visual effects, and 3ds Max for modelling and architectural visualisation, especially when files come from CAD and BIM tools. Both are annual named-user subscriptions with Arnold included. Match seats to roles, buy the tool your main revenue depends on, and add the other for one or two people if needed.",
    qas: [],
  },
  "/blog/business-laptop-buying-guide-india": {
    brand: "multi",
    answer:
      "Choose business laptops by role: group staff into two or three standard configurations, then match processor, memory, storage, warranty and operating system to each. Business models usually ship with Windows 11 Pro, which can be managed centrally, and offer onsite warranty options. Treat 8 GB of memory as a floor and 16 GB as more comfortable. Compare quotations on the same configuration.",
    qas: [],
  },
};
