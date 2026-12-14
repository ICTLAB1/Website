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
  /** The publisher's page the facts were read from. Empty where the facts come from the build list held in our own catalogue. */
  sourceUrl: string;
  /** Where the facts come from when there is no publisher address. */
  sourceNote?: string;
  /** Date the source was read, ISO. */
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
  "hp-255-g10-notebook": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-laptops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP 255 G10 is a 15.6-inch business notebook from HP's commercial range, the larger-screen member of the 245, 250R and 240R family we list. It is supplied here for offices, schools and government buyers that put their own software image on every machine, so every build ships with FreeDOS 3.0 and no Windows licence.",
    includesHeading: "Builds we supply",
    includes: [
      "Two builds, both on an AMD Ryzen 3 7335U processor with a 512 GB SSD",
      "Memory is 8 GB DDR5 on one build and 8 GB + 8 GB DDR5 on the other, which is the quickest way to tell them apart",
      "A 15.6-inch HD display in silver, with no carry bag in the box",
      "One year of warranty on both builds",
      "Each build has its own HP part number, so a quotation can name the exact one",
    ],
    suits: "It suits organisations that want a plain, large-screen laptop for everyday office work and that already have a standard Windows image and licences to load. A buyer who wants Windows pre-installed should check that with us before ordering, since none of these builds include it.",
    compare: "For a smaller 14-inch body look at the [HP 245 G10](/products/hp-245-g10-notebook); the [HP 250R G10](/products/hp-250r-g10-notebook) offers Intel processors, more memory options and some builds with a full-HD display.",
    buying: "Tell us the quantity and which memory build you want, and we raise a written quotation against the part number, with a GST invoice following the order.",
  },
  "hp-245-g10-notebook": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-laptops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP 245 G10 is the 14-inch notebook in HP's commercial G10 line. The smaller screen makes it the easier one to carry between desks, classrooms and site offices, and the catalogue lists it with FreeDOS only, for buyers who load their own operating system.",
    includesHeading: "The build we supply",
    includes: [
      "One build, part number D3NU4AT",
      "AMD Ryzen 5 7530U processor with 16 GB of DDR4-3200 memory",
      "512 GB SSD for storage",
      "A 14-inch HD display, supplied without a carry bag",
      "FreeDOS 3.0 and a one-year warranty",
    ],
    suits: "It fits staff who travel with their laptop or share it between locations, and teams that want more memory than the entry builds of its sister models without paying for a workstation. Because it is a single listed build, it works best for repeat orders of the same specification.",
    compare: "The [HP 255 G10](/products/hp-255-g10-notebook) has a larger 15.6-inch screen but starts at 8 GB of memory. The [HP 240R G10](/products/hp-240r-g10-notebook) is the lighter-looking aluminium model, with an Intel Core 7 processor and a backpack in the box.",
    buying: "Send us the quantity and the delivery location; the write-up of the part number and the warranty goes on the quotation, with a GST invoice following the order.",
  },
  "hp-240r-g10-notebook": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-laptops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP 240R G10 is the best equipped notebook of HP's commercial G10 family on our list: a single build with an Intel Core 7 processor, a full-HD display, a fingerprint reader and a Turbo Silver aluminium finish. It is supplied with DOS, so the buyer installs the operating system.",
    includesHeading: "The build we supply",
    includes: [
      "Part number C8HT9PT, the only build listed for this model",
      "Intel Core 7 150U processor, 8 GB of memory and a 512 GB SSD",
      "FHD display and a fingerprint reader",
      "Black keyboard in a Turbo Silver aluminium body",
      "One year of onsite warranty, with a backpack included",
    ],
    suits: "It is aimed at managers, field staff and anyone given a laptop as part of a role, where the fingerprint reader and the backpack matter and where onsite warranty is preferred to carry-in repair. The fixed specification keeps a mixed fleet simple.",
    compare: "The [HP 250R G10](/products/hp-250r-g10-notebook) shares the Intel processor family but offers several builds and larger memory options, while the [HP 245 G10](/products/hp-245-g10-notebook) is the AMD option with a plain HD screen.",
    buying: "Quote it by quantity and part number; because it is one build there is nothing to choose, and the quotation carries the warranty terms and a GST invoice.",
  },
  "hp-250r-g10-notebook": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-laptops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP 250R G10 is a 15.6-inch business notebook offered here in four builds, which makes it the most flexible of the HP G10 notebooks we list. The builds step up through three Intel processors and three memory sizes, and all are supplied with DOS or FreeDOS and no Windows licence.",
    includesHeading: "Builds we supply",
    includes: [
      "Four builds, each with its own HP part number",
      "Processors from the Intel Core 3 100U, through the Core 5 120U to the Core 7 150U",
      "Memory of 8 GB or 24 GB, and storage of 512 GB or 1 TB SSD, depending on the build",
      "A 15.6-inch display, HD or full HD by build; the top builds add a spill-resistant backlit keyboard with a numeric keypad",
      "One year of warranty on every build; the carry bag is included on one build only",
    ],
    suits: "It suits organisations that want one model for several roles: the entry build for light office tasks, and the 24 GB builds for people who keep many applications and documents open. Check the bag and fingerprint notes against the build you order.",
    compare: "Choose the [HP 255 G10](/products/hp-255-g10-notebook) for AMD processors at a simpler specification, or the [HP 240R G10](/products/hp-240r-g10-notebook) for one fixed Intel Core 7 build with a backpack.",
    buying: "Give us the quantity for each build and we quote them together on one document, with a GST invoice following the order.",
  },
  "hp-pro-small-form-factor-280-g9": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-desktops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP Pro Small Form Factor 280 G9 is a compact desktop from HP's commercial range. It takes up little space under a desk or on a counter, and the two builds we list come with Windows 11 Pro already installed.",
    includesHeading: "Builds we supply",
    includes: [
      "Two builds, both on an Intel Core i3-12100 processor",
      "Memory of 8 GB or 16 GB DDR4, with a 256 GB or 512 GB SSD, depending on the build",
      "Windows 11 Pro on both builds",
      "A three-year warranty",
      "The larger build adds Wi-Fi 6 and Bluetooth 5",
    ],
    suits: "It suits reception desks, back offices, billing counters and classrooms, where several identical entry machines are bought together and the user needs a ready-to-use Windows system rather than a bare one.",
    compare: "The [HP Pro 400 G9 Small Form Factor](/products/hp-pro-400-g9-small-form-factor) offers faster Intel processors and, on some builds, an optical drive and a longer warranty. The [HP Pro Tower 280 G9](/products/hp-pro-tower-280-g9) is the larger tower version of this same 280 series.",
    buying: "Tell us the quantity and which of the two builds you need, and the quotation will name the part numbers, with a GST invoice following the order.",
  },
  "hp-prodesk-2-small-form-factor-g1i": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-desktops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP ProDesk 2 Small Form Factor G1i is a newer compact desktop in HP's ProDesk line, built on 14th-generation Intel processors and DDR5 memory. Both builds we list ship with FreeDOS, so the organisation installs its own operating system.",
    includesHeading: "Builds we supply",
    includes: [
      "Two builds: an Intel Core i5-14500 with 8 GB of memory, and a Core i7-14700 with 16 GB",
      "DDR5 memory and a 512 GB SSD on both",
      "Wi-Fi 6 with Bluetooth 5.4",
      "FreeDOS, with no Windows licence supplied",
      "Three years of warranty",
    ],
    suits: "It is the option for buyers who want current-generation processors and wireless built in on a small desktop, and who have their own Windows image and licences. The i7 build is for heavier users who keep many applications open.",
    compare: "Next to it in our list are the [HP Pro Small Form Factor 280 G9](/products/hp-pro-small-form-factor-280-g9), which is older and comes with Windows 11 Pro, and the [HP Pro 400 G9 Small Form Factor](/products/hp-pro-400-g9-small-form-factor), which offers more storage layouts.",
    buying: "Send us the quantity for each build; we raise the quotation against the part numbers, with a GST invoice following the order.",
  },
  "hp-pro-400-g9-small-form-factor": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-desktops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP Pro 400 G9 Small Form Factor is the widest-ranging compact desktop on our HP list. Its three builds differ more than most: processor generation, memory type, storage layout, operating system and warranty length all change from one part number to the next.",
    includesHeading: "Builds we supply",
    includes: [
      "Three builds, each with its own part number",
      "Intel Core i5-12500, i7-12700 and i7-14700 processors, with 8 GB of DDR4 or DDR5 memory",
      "Storage as a 512 GB SSD, a 1 TB hard disk, or a 512 GB SSD with a 1 TB hard disk together",
      "One build includes a DVD-RW optical drive",
      "FreeDOS or Windows 11 Pro, with a one-year or a five-year warranty depending on the build",
    ],
    suits: "It suits buyers who need a specific combination, for example a large internal disk for local records, an optical drive for legacy media, or five years of warranty on a machine that stays in service for a long time. Read the part number carefully, because the builds are not interchangeable.",
    compare: "The [HP Pro 400 G9 Microtower](/products/hp-pro-400-g9-microtower) is the full-size case for the same series, and the [HP ProDesk 2 Small Form Factor G1i](/products/hp-prodesk-2-small-form-factor-g1i) is the newer small model with Wi-Fi 6 and a three-year warranty.",
    buying: "Tell us the quantity of each build and whether you want Windows 11 Pro; we price each part number separately and put them on one quotation with a GST invoice.",
  },
  "hp-prodesk-2-tower-g1a": {
    sourceUrl: "",
    sourceNote: "Build list held in the TechZoid catalogue (prisma/seed-data/hardware/hp-commercial-desktops.json, checked 2026-11-24)",
    checked: "2026-11-24",
    what: "The HP ProDesk 2 Tower G1a is a microtower desktop in HP's commercial line, and the AMD option among the desktops we list. All three builds use Ryzen processors with built-in graphics and DDR5 memory, and all are supplied with FreeDOS.",
    includesHeading: "Builds we supply",
    includes: [
      "Three builds, ordered by part number, stepping up from Ryzen 3 to Ryzen 7",
      "Ryzen 3 8300G, Ryzen 5 8500G and Ryzen 7 8700G processors from AMD",
      "8 GB or 16 GB of DDR5 memory, with a 512 GB or 1 TB SSD",
      "Wi-Fi 6E and Bluetooth",
      "A one-year warranty on the entry build, and three years on the other two",
    ],
    suits: "It suits offices that want an upgradeable tower rather than a compact box, and designers or analysts who benefit from the stronger Ryzen 7 build. Buyers who prefer Intel should look at the Pro 400 and Pro 280 towers instead.",
    compare: "The [HP Pro 400 G9 Microtower](/products/hp-pro-400-g9-microtower) and the [HP Pro Tower 280 G9](/products/hp-pro-tower-280-g9) are the Intel towers in the same list, so this is the one to choose when AMD is a requirement.",
    buying: "Quote by quantity for each build; we confirm the part numbers, the warranty length and the operating-system plan with you, with a GST invoice following the order.",
  },
  "microsoft-defender-for-business": {
    sourceUrl: "https://learn.microsoft.com/en-us/defender-business/mdb-overview",
    checked: "2026-12-14",
    what: "Microsoft Defender for Business is endpoint security for smaller organisations. It is built on the same technology as Microsoft's enterprise product, Defender for Endpoint, and it protects laptops, desktops and phones against ransomware, malware and phishing without needing a dedicated security team to run it.",
    includes: [
      "Next-generation antivirus protection and attack surface reduction on devices",
      "Endpoint detection and response, tuned for small IT teams",
      "Automated investigation and clean-up, with automatic attack disruption",
      "A guided set-up with default security policies, so protection is working from the first day",
      "Coverage for Windows, and apps for Mac, iOS and Android",
      "Core vulnerability management, threat analytics and a monthly security summary",
    ],
    suits: "Microsoft positions it for small and medium-sized businesses, and says no specialised security knowledge is needed to use it. It fits an office where one person looks after IT alongside everything else.",
    compare: "Against Microsoft's enterprise Defender for Endpoint, it covers the first plan and some of the features of the second, such as detection and response and automated investigation, but leaves out the Microsoft Threat Experts service and the longer data retention with advanced hunting. [Microsoft 365 Business Premium](/products/microsoft-365-business-premium) includes Defender for Business and adds further security and productivity tools.",
    buying: "Defender for Business is offered as a standalone subscription for eligible organisations and is also part of Business Premium. Protection for servers needs additional licences, so tell us how many servers you run and we will check what applies.",
  },
  "microsoft-intune-plan-1": {
    sourceUrl: "https://learn.microsoft.com/en-us/intune/fundamentals/licensing",
    checked: "2026-12-14",
    what: "Microsoft Intune Plan 1 is the base Intune service: a cloud tool for managing an organisation's devices and apps from one web console. It enrols, configures, secures and updates devices without any servers of your own to run.",
    includes: [
      "Management of Android, iOS and iPadOS, Linux, macOS and Windows devices",
      "Device management, app management, or both together, including removing work data from a device without wiping the whole thing",
      "App deployment and app protection policies",
      "A device compliance result that Microsoft Entra Conditional Access can use to decide who gets in; Conditional Access itself needs Entra ID P1",
      "One web admin centre, with every action also available through the Microsoft Graph interface",
    ],
    suits: "It fits organisations that want company and personal devices to meet a security standard before they reach company email and files, and that would rather manage this from the cloud than from an on-site server.",
    compare: "Microsoft describes the other Intune offers as additions to this one: Plan 2 adds advanced management such as Remote Help and Advanced Analytics, and the Intune Suite includes Plan 2 and adds further management and security tools on top.",
    buying: "Intune is needed for each user or device that benefits from the service, and many organisations already receive it inside a Microsoft 365 bundle. A device-only version exists for shared devices such as kiosks, though it does not support app protection or Conditional Access. Tell us what you already hold and we will say whether a separate licence is needed.",
  },
  "sonicwall-sma-series-secure-mobile-access": {
    sourceUrl: "https://www.sonicwall.com/products/remote-access",
    checked: "2026-12-14",
    what: "SonicWall's Secure Mobile Access range is a gateway that lets staff reach company applications from outside the office. The applications can sit in your own server room, in a cloud service or in a mix of both, and the person can connect from a managed company laptop or from a personal device.",
    includes: [
      "Checks of who the user is and whether the device is in a healthy state before access is allowed",
      "Fine-grained access rules, a Layer-3 SSL VPN and browser-only access that needs no installed client",
      "Physical and virtual appliances, including virtual versions for ESXi, Hyper-V, AWS and Azure",
      "One portal for data-centre, cloud and software-as-a-service resources",
      "FIPS 140-2 certifications",
    ],
    suits: "SonicWall pitches it at organisations that are moving applications to the cloud and letting people bring their own devices, and describes its SMA 1000 Series as built for organisations of every size.",
    compare: "SonicWall's own page lists the SMA 1000 Series as the current line. Its older SMA 100 Series is marked end of sale and end of support, so confirm the exact model with us before buying, and ask about SonicWall's trade-in offer if you still run an SMA 100.",
    buying: "Licensing for the SMA 1000 Series is described by SonicWall as flexible, without further detail on the page, so we confirm the exact model, the user count and the support term with you before writing the quotation.",
  },
  "sonicwall-sonicwave-access-points": {
    sourceUrl: "https://www.sonicwall.com/products/secure-wireless",
    checked: "2026-12-14",
    what: "SonicWave is SonicWall's range of Wi-Fi access points for business, split into an indoor Wi-Fi 6 series and an outdoor series. The access points join the wider SonicWall security family, so wireless traffic can be filtered by the same services as the wired network.",
    includes: [
      "The 600 Series, indoor ceiling-mounted Wi-Fi 6 (802.11ax) access points, which SonicWall lists as models 621, 641 and 681",
      "The 400 Series, outdoor access points on 802.11ac Wave 2, with the 432o built to resist dust and water",
      "WPA3 support, plus Capture ATP and content filtering for wireless traffic",
      "Zero-touch set-up through the SonicExpress mobile app",
      "Cloud management through Wireless Network Manager, which also manages SonicWall switches",
      "A free WiFi Planner tool for site surveys and deciding where to place units",
    ],
    suits: "The 600 Series is pitched at businesses with many devices on busy networks, the 400 Series at outdoor areas such as yards and car parks, and Wireless Network Manager at service providers who manage several customers.",
    compare: "The practical split is indoor against outdoor: the 600 Series is the newer Wi-Fi 6 ceiling model, while the 400 Series is outdoor and older-generation 802.11ac. Pair either with SonicWall's [switch range](/products/sonicwall-switch-series) for power and cabling.",
    buying: "Send us the floor plan or the number of areas to cover; we match the series to indoor and outdoor needs and add the cloud-management and security subscriptions on the same quotation.",
  },
  "sonicwall-switch-series": {
    sourceUrl: "https://www.sonicwall.com/products/network-access-switches",
    checked: "2026-12-14",
    what: "SonicWall's switch range is a family of managed network switches made for high-power Power over Ethernet, modern wireless and central management. They are designed to sit alongside SonicWall firewalls and access points as part of one network.",
    includes: [
      "Multi-gigabit and 10-gigabit options in the SWS24 and SWS34 lines",
      "High-power PoE for access points, cameras and other connected devices",
      "Layer 3 switching with routing between VLANs",
      "Several switches managed as one stack from a single console, SonicWall Unified Management",
      "Zero-touch deployment for branch and distributed sites",
      "VLANs, QoS, 802.1X and access control lists for segmentation",
    ],
    suits: "SonicWall aims the range at organisations with many sites, such as retail, healthcare, manufacturing, finance, education and hospitality, and especially at those that want to keep their existing cabling.",
    compare: "SonicWall describes four lines: SWS12 is the smallest, with gigabit ports only; SWS14 adds higher gigabit port counts with 10-gigabit uplinks; SWS24 adds 2.5-gigabit access ports; and SWS34 has 10-gigabit copper access ports. Pair them with [SonicWave access points](/products/sonicwall-sonicwave-access-points).",
    buying: "Tell us the number of ports, the PoE load and the speeds you need; we pick the line from those, check the current status of the models, and quote them together with any support terms.",
  },
  "sophos-switch-series": {
    sourceUrl: "https://www.sophos.com/en-us/products/sophos-switch",
    checked: "2026-12-14",
    what: "Sophos Switch is a range of access switches that connect and power the wired and wireless devices at the edge of a network. They are managed from Sophos Fusion, the same cloud console Sophos uses for its firewalls and access points.",
    includes: [
      "VLAN segmentation, to contain an infection and keep guest devices apart",
      "PoE to power access points, cameras and IP phones",
      "Zero-touch onboarding, by entering the serial number in Sophos Fusion",
      "Active Threat Response, which isolates a compromised host across Sophos switches and AP6 access points",
      "Stacking with link aggregation for speed and redundancy",
      "Management from Fusion, a local web page, the command line or SNMP",
    ],
    suits: "Sophos positions it for small and medium businesses, branch offices, retail and franchise outlets, remote and home offices, and SD-branch set-ups that use its SD-RED device.",
    compare: "Three lines are named on the Sophos page: the 100 Series with gigabit ports and SFP or SFP+ slots, the 200 Series with 2.5-gigabit and gigabit ports plus SFP+, and the 1000 Series with 10-gigabit ports plus SFP+, which is offered only as an 8-port model. Their firewalls are covered on the [XGS firewall page](/products/sophos-xgs-series-firewalls).",
    buying: "Sophos says Fusion management needs a support and services subscription, while the local web page, command line and SNMP come with the hardware. We price the switch, the subscription and the support term together.",
  },
  "sophos-xgs-series-firewalls": {
    sourceUrl: "https://www.sophos.com/en-us/products/next-gen-firewall",
    checked: "2026-12-14",
    what: "The XGS Series is Sophos's range of firewall hardware. Each appliance runs Sophos Firewall software, which Sophos builds around speeding up trusted traffic and inspecting the rest closely.",
    includes: [
      "Automated patching, a configuration health check and remote integrity monitoring on Sophos Firewall version 22 and later",
      "The Xstream architecture, with FastPath to speed up trusted traffic",
      "High-performance TLS inspection and built-in NDR Essentials with AI detection engines",
      "Active Threat Response and Synchronized Security, which isolate a compromised device",
      "An integrated zero-trust network access gateway and SD-WAN with orchestration",
      "Sophos Fusion cloud management, with zero-touch deployment for firewalls and SD-RED devices",
    ],
    suits: "Sophos's own solution pages target enterprises, remote and hybrid workers, cloud environments, small offices, retail and multi-branch organisations and schools.",
    compare: "Sophos separates its protection into bundles: the more advanced features such as NDR Essentials come with the Xstream Protection or Xstream Plus bundles, while cloud management and zero-touch deployment are included. For the switches that sit behind it, see the [Sophos Switch series](/products/sophos-switch-series).",
    buying: "Tell us the number of users, the internet speed and the sites to be linked; we match a model to that, confirm the protection bundle with you and quote the hardware and subscription on one document.",
  },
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
  HARDWARE: "a configured-to-order build",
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
  const price = priceLabel === "price on request" ? (variant?.licenceType === "HARDWARE" ? "quoted on request to your configuration and quantity" : "quoted on request") : `listed at ${priceLabel}`;
  return `${withTerm}, ${price}`;
}
