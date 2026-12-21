/**
 * Product facts taken from each publisher's own official page, restated in our words.
 *
 * Only a fact the publisher's page states goes in here. No price, stock level or delivery time is ever kept in this
 * file: prices come from the catalogue. A product with no entry keeps the generic page, with no filler rows.
 *
 *  - `quickAnswer`: one line, what it is and who buys it. The price or "quote on request" is added after it.
 *  - `whatIs`: three or four sentences of product facts; shown under "What is <product>?".
 *  - `facts`: rows for "quick facts" (deployment options, what it protects, form factors, licensing).
 *  - `source`: the publisher page the facts were read from, for the next person who checks them.
 */
export type ProductFacts = {
  quickAnswer: string;
  whatIs: string[];
  facts: Array<[label: string, value: string]>;
  source: string;
};

const FORTINET = "https://www.fortinet.com/products";
const LEARN_LTSC = "https://learn.microsoft.com/office/ltsc/2024/overview";
const LEARN_RDS = "https://learn.microsoft.com/windows-server/remote/remote-desktop-services/rds-client-access-license";
const LEARN_SQL = "https://learn.microsoft.com/sql/sql-server/editions-and-components-of-sql-server-2022";

export const PRODUCT_FACTS: Record<string, ProductFacts> = {
  "fortinet-fortiweb": {
    quickAnswer: "FortiWeb is Fortinet's web application and API firewall, bought by teams that publish websites, portals and APIs to the internet.",
    whatIs: [
      "FortiWeb sits in front of web applications and APIs and filters what reaches them. Fortinet says it covers the OWASP Top 10 risks, malicious bots and DDoS attacks.",
      "It can discover and protect APIs, and it watches the scripts that run in a visitor's browser, which Fortinet links to PCI DSS script monitoring. Machine-learning anomaly detection helps it spot traffic that does not look normal.",
      "It works alongside FortiGate and FortiSandbox for wider protection.",
    ],
    facts: [
      ["Protects", "Web applications and APIs"],
      ["Threats covered", "OWASP Top 10, bots, DDoS"],
      ["Form factors", "Hardware, virtual machine, SaaS and public-cloud marketplaces"],
    ],
    source: `${FORTINET}/web-application-firewall/fortiweb`,
  },
  "fortinet-fortiadc": {
    quickAnswer: "FortiADC is Fortinet's application delivery controller, bought by teams that need to spread traffic across servers and keep applications fast and available.",
    whatIs: [
      "FortiADC is an application delivery controller: it balances load across servers and speeds up the applications behind it.",
      "Fortinet builds in a web application firewall, intrusion prevention, SSL inspection, link load balancing and user authentication, so one device covers several jobs.",
      "It also works as an agentless application gateway.",
    ],
    facts: [
      ["Main job", "Server load balancing and application acceleration"],
      ["Built-in security", "Web application firewall, IPS, SSL inspection"],
      ["Form factors", "Hardware, virtual appliance, and AWS, Azure, Google Cloud and Oracle Cloud marketplaces"],
    ],
    source: `${FORTINET}/application-delivery-controller/fortiadc`,
  },
  "fortinet-fortivoice": {
    quickAnswer: "FortiVoice is Fortinet's business phone system, with FortiFone handsets, bought by offices that want calling, meetings and messaging in one system.",
    whatIs: [
      "FortiVoice is a unified-communications system that brings calling, conferencing, chat, fax and mobile access together.",
      "It runs on a physical or virtual appliance, or from the cloud. Fortinet states that FortiVoice Cloud is offered in North America only.",
      "It is designed to work with FortiGate and SD-WAN.",
    ],
    facts: [
      ["Covers", "Calling, conferencing, chat, fax, mobility"],
      ["Handsets", "FortiFone"],
      ["Deployment", "Physical appliance, virtual appliance or cloud"],
    ],
    source: `${FORTINET}/business-phone-systems/fortivoice-fortifone`,
  },
  "fortinet-fortiddos": {
    quickAnswer: "FortiDDoS is Fortinet's DDoS protection appliance, bought by organisations whose websites and services must stay online under attack.",
    whatIs: [
      "FortiDDoS sits inline and is purpose-built to stop distributed denial-of-service attacks. Fortinet describes its mitigation as fully autonomous.",
      "It inspects small packets at up to 77 million packets per second, according to Fortinet.",
      "Models range from entry-level virtual machines up to ultra-high-end hardware appliances, with high availability and bypass options on the hardware.",
    ],
    facts: [
      ["Protects against", "DDoS attacks"],
      ["Placement", "Inline"],
      ["Models", "Virtual machines to high-end hardware appliances"],
    ],
    source: `${FORTINET}/ddos/fortiddos`,
  },
  "fortinet-fortimail": {
    quickAnswer: "FortiMail is Fortinet's email security product, bought by organisations that want to block phishing and email fraud.",
    whatIs: [
      "FortiMail protects against phishing, business email compromise, impersonation and account takeover.",
      "It also protects cloud email such as Microsoft 365 and Google Workspace. Fortinet now names the family FortiMail Email and Workspace Security.",
    ],
    facts: [
      ["Protects", "Email, including Microsoft 365 and Google Workspace"],
      ["Threats covered", "Phishing, business email compromise, impersonation, account takeover"],
    ],
    source: `${FORTINET}/email-security`,
  },
  "fortinet-fortisandbox": {
    quickAnswer: "FortiSandbox is Fortinet's sandbox for analysing suspicious files, bought by security teams that need to catch zero-day threats and ransomware.",
    whatIs: [
      "FortiSandbox analyses files that may be malicious, using AI and machine learning together with static and dynamic analysis.",
      "Fortinet says it returns verdicts in under a second and targets zero-day threats and ransomware.",
      "It is available as on-premises hardware, a virtual machine, cloud-hosted or SaaS; the FortiSandbox 3000G is a hardware appliance.",
    ],
    facts: [
      ["Analysis", "AI/ML, static and dynamic"],
      ["Targets", "Zero-day threats and ransomware"],
      ["Form factors", "Hardware, virtual machine, cloud-hosted, SaaS"],
    ],
    source: `${FORTINET}/fortisandbox`,
  },
  "fortinet-fortiauthenticator": {
    quickAnswer: "FortiAuthenticator is Fortinet's identity and access management product, bought by organisations that want single sign-on and multi-factor sign-in.",
    whatIs: [
      "FortiAuthenticator provides identity and access management, including single sign-on and multi-factor authentication with FortiToken or FIDO2.",
      "It connects to LDAP and Active Directory, manages certificates used for VPN and Wi-Fi, and handles guest access.",
    ],
    facts: [
      ["Sign-in", "Single sign-on and multi-factor (FortiToken, FIDO2)"],
      ["Directories", "LDAP and Active Directory"],
      ["Also handles", "Certificates for VPN and Wi-Fi, guest management"],
    ],
    source: `${FORTINET}/identity-access-management/fortiauthenticator`,
  },
  "fortinet-fortianalyzer": {
    quickAnswer: "FortiAnalyzer is Fortinet's log analytics product, bought by network and security operations teams that want logs, reports and alerts in one place.",
    whatIs: [
      "FortiAnalyzer collects logs into a single data lake for network and security operations teams.",
      "It includes built-in threat detection, playbooks and reports, and Fortinet's FortiAI-Assist with 18 agents.",
    ],
    facts: [
      ["Main job", "Log analytics and reporting"],
      ["Used by", "Network and security operations teams"],
      ["Built in", "Threat detection, playbooks, reports, FortiAI-Assist"],
    ],
    source: `${FORTINET}/management/fortianalyzer`,
  },
  "fortinet-forticam-fortirecorder": {
    quickAnswer: "FortiCam and FortiRecorder are Fortinet's network video surveillance products, bought by sites that want cameras and recording on their own network.",
    whatIs: [
      "Fortinet's video surveillance range covers FortiCamera, FortiRecorder and the FortiCentral video management software, with AI analytics.",
      "It can be deployed as hardware, a virtual machine, in the cloud or as a hybrid of these.",
    ],
    facts: [
      ["Products", "FortiCamera, FortiRecorder, FortiCentral VMS"],
      ["Deployment", "Hardware, virtual machine, cloud or hybrid"],
    ],
    source: `${FORTINET}/network-based-video-security/forticam-fortirecorder`,
  },
  "fortinet-fortiswitch": {
    quickAnswer: "FortiSwitch is Fortinet's range of secure Ethernet switches, bought by small and mid-size offices that already run FortiGate.",
    whatIs: [
      "FortiSwitch switches are managed from a FortiGate, FortiGate Cloud or FortiLAN Cloud, so switching and security share one console.",
      "Fortinet lists PoE+, layer 3 features, built-in network access control and zero-touch provisioning.",
    ],
    facts: [
      ["Managed from", "FortiGate, FortiGate Cloud or FortiLAN Cloud"],
      ["Features", "PoE+, layer 3, network access control, zero-touch provisioning"],
    ],
    source: `${FORTINET}/smallbusiness/secure-switching`,
  },
  "fortinet-fortigate-40f": {
    quickAnswer: "FortiGate 40F is one of Fortinet's FortiGate next-generation firewalls, bought by small sites and branch offices that want security and networking in one box.",
    whatIs: [
      "FortiGate is Fortinet's next-generation firewall family. It is built on Fortinet's own security processors and backed by FortiGuard security services.",
      "Fortinet's firewall page lists the 40F with a threat protection throughput of 600 Mbps, near the small end of the range.",
      "The family includes integrated SD-WAN and built-in zero-trust network access, and Fortinet offers variants with Wi-Fi, LTE, PoE, DSL and bypass across the range.",
    ],
    facts: [
      ["Family", "FortiGate next-generation firewall"],
      ["Threat protection throughput", "600 Mbps (Fortinet's listing)"],
      ["Built into the family", "SD-WAN, zero-trust network access"],
    ],
    source: `${FORTINET}/next-generation-firewall`,
  },
  "fortinet-fortigate-90g": {
    quickAnswer: "FortiGate 90G is one of Fortinet's FortiGate next-generation firewalls, bought by branch offices and mid-size sites that need more throughput than the entry models.",
    whatIs: [
      "FortiGate is Fortinet's next-generation firewall family. It is built on Fortinet's own security processors and backed by FortiGuard security services.",
      "Fortinet's firewall page lists the 90G with a threat protection throughput of 2.2 Gbps, and publishes a separate data sheet for the 90G series.",
      "The family includes integrated SD-WAN and built-in zero-trust network access.",
    ],
    facts: [
      ["Family", "FortiGate next-generation firewall"],
      ["Threat protection throughput", "2.2 Gbps (Fortinet's listing)"],
      ["Built into the family", "SD-WAN, zero-trust network access"],
    ],
    source: `${FORTINET}/next-generation-firewall`,
  },
  "fortinet-fortimanager": {
    quickAnswer: "FortiManager is Fortinet's central management console, bought by teams that run many FortiGate firewalls and want to manage them from one place.",
    whatIs: [
      "FortiManager automates network and security management across the Fortinet Security Fabric. It offers best-practice templates for zero-touch provisioning of firewalls, SD-WAN and SD-Branch.",
      "It manages FortiGate firewalls in several forms, including virtual machines and standard or ruggedised hardware, and extends to FortiSwitch, FortiAP and FortiExtender.",
      "Fortinet also offers it as FortiManager Cloud and includes a generative-AI assistant called FortiAI-Assist.",
    ],
    facts: [
      ["Main job", "Central management of FortiGate and the Security Fabric"],
      ["Also manages", "FortiSwitch, FortiAP, FortiExtender"],
      ["Provisioning", "Templates and zero-touch provisioning"],
    ],
    source: `${FORTINET}/management/fortimanager`,
  },
  "fortinet-fortiap": {
    quickAnswer: "FortiAP is Fortinet's range of secure wireless access points, bought by offices and campuses that want Wi-Fi managed alongside their FortiGate firewall.",
    whatIs: [
      "FortiAP access points bring Wi-Fi into the Fortinet Security Fabric, with security and visibility built in.",
      "Fortinet says they can be deployed indoors or outdoors and managed either from a FortiGate or from the cloud, scaling from one to 10,000 access points.",
      "They can also hand traffic to Fortinet's SASE service to protect small branch sites without extra appliances.",
    ],
    facts: [
      ["Managed from", "FortiGate or cloud"],
      ["Deployment", "Indoor or outdoor"],
      ["Scale", "1 to 10,000 access points (Fortinet's figure)"],
    ],
    source: `${FORTINET}/wireless-access-points`,
  },
  "microsoft-project-plan-3": {
    quickAnswer: "Project Plan 3 is Microsoft's per-user subscription that includes the Project desktop app, bought by teams that schedule projects and manage resources.",
    whatIs: [
      "Microsoft describes the Project desktop client as project management software with automated scheduling, resource management and built-in reporting.",
      "Plan 3 and Plan 5 are the two subscriptions that include it. The feature list includes Gantt and timeline views, critical path, baselines, resource levelling, costing and budgeting, and custom reports.",
      "It can work standalone or connect to Project Online, and it opens and saves .mpp files and Excel files.",
    ],
    facts: [
      ["Licensed per", "User, subscription"],
      ["Includes", "Project desktop client"],
      ["Planning tools", "Gantt, timelines, critical path, baselines"],
      ["Files", ".mpp and Excel import and export"],
    ],
    source: "https://learn.microsoft.com/office365/servicedescriptions/project-online-service-description/project-online-desktop-client-service-description",
  },
  "visual-studio-professional": {
    quickAnswer: "Visual Studio Professional is a Microsoft developer subscription that includes the Visual Studio IDE, bought by development teams.",
    whatIs: [
      "Visual Studio subscriptions include the Visual Studio IDE and a set of tools, services and training. Microsoft notes that the benefits depend on the subscription type.",
      "Subscriptions are sold through volume licensing, through Cloud Solution Provider partners, at retail and as monthly cloud subscriptions.",
      "Microsoft states that it no longer offers new annual Visual Studio Professional subscriptions as cloud subscriptions; existing customers can still renew, and monthly cloud subscriptions can still be bought.",
    ],
    facts: [
      ["Includes", "Visual Studio IDE; other benefits depend on subscription"],
      ["Sold through", "Volume licensing, CSP partners, retail, monthly cloud"],
    ],
    source: "https://learn.microsoft.com/visualstudio/subscriptions/what-are-subscriptions",
  },
  "microsoft-teams-essentials": {
    quickAnswer: "Teams Essentials is a standalone Microsoft Teams subscription, bought by small businesses that want meetings and chat without a full Microsoft 365 plan.",
    whatIs: [
      "Microsoft describes Teams Essentials as a standalone Teams subscription with meetings, chat and collaboration for small businesses.",
      "It uses Microsoft Entra identity and can be bought directly from Microsoft or through Microsoft Cloud Partners.",
      "Microsoft's Teams limits page says plans like this one can host online meetings for up to 300 people.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Meeting size", "Up to 300 people"],
      ["Sign-in", "Microsoft Entra identity"],
    ],
    source: "https://learn.microsoft.com/microsoftteams/get-started-with-teams-essentials",
  },
  "office-365-e3": {
    quickAnswer: "Office 365 E3 is Microsoft's enterprise Office subscription, bought by organisations that want the Office apps and cloud services with no user cap.",
    whatIs: [
      "Microsoft's plan comparison shows Office 365 E3 with Exchange Online, SharePoint Online, OneDrive, Office apps for the web and the desktop Office apps.",
      "It does not include Project, and Power BI is listed only on E5.",
    ],
    facts: [
      ["Includes", "Exchange Online, SharePoint, OneDrive, desktop Office apps"],
      ["Not included", "Project, Power BI"],
    ],
    source: "https://learn.microsoft.com/office365/servicedescriptions/office-365-platform-service-description/office-365-plan-options",
  },
  "dynamics-365-business-central-essentials": {
    quickAnswer: "Business Central Essentials is a user licence for Microsoft's business management software, bought by growing companies that run finance, sales, purchasing and stock in one system.",
    whatIs: [
      "Microsoft says Business Central covers essentials such as financial reporting, sales, purchasing and inventory management.",
      "Essentials and Premium are the two main paid user licences. Premium adds manufacturing and service management.",
      "Microsoft states that Business Central licences are bought through Cloud Solution Provider partners.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Covers", "Financials, sales, purchasing, inventory"],
      ["Bought through", "Cloud Solution Provider partners"],
    ],
    source: "https://learn.microsoft.com/dynamics365/business-central/dev-itpro/deployment/licensing",
  },
  "dynamics-365-business-central-premium": {
    quickAnswer: "Business Central Premium is the fuller user licence for Microsoft's business management software, bought by companies that also run manufacturing or service management.",
    whatIs: [
      "Premium shows all the actions and fields for all business functionality, including manufacturing and service management, according to Microsoft.",
      "Users with an Essentials licence cannot sign in to a company that has switched to the Premium experience.",
      "Microsoft states that Business Central licences are bought through Cloud Solution Provider partners.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Adds over Essentials", "Manufacturing and service management"],
      ["Bought through", "Cloud Solution Provider partners"],
    ],
    source: "https://learn.microsoft.com/dynamics365/business-central/ui-experiences",
  },
  "dynamics-365-customer-service-professional": {
    quickAnswer: "Dynamics 365 Customer Service Professional is Microsoft's lighter customer-service licence, bought by businesses with simpler support needs.",
    whatIs: [
      "Microsoft says Professional is targeted at businesses that have fewer needs and do not require the full capabilities of the Enterprise licence.",
      "You cannot mix Enterprise and Professional users on the same instance, under the contract terms Microsoft describes.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Aimed at", "Businesses with fewer requirements than Enterprise"],
      ["Note", "Enterprise and Professional users cannot share an instance"],
    ],
    source: "https://learn.microsoft.com/dynamics365/customer-service/implement/move-cs-enterprise-cs-professional",
  },
  "dynamics-365-customer-service-enterprise": {
    quickAnswer: "Dynamics 365 Customer Service Enterprise is Microsoft's full customer-service licence, bought by support teams that handle cases across several channels.",
    whatIs: [
      "Microsoft lists case tracking, a shared knowledge base, unified routing, voice and other channels, service-level agreements and reporting among Customer Service's capabilities.",
      "Representatives work in Copilot Service workspace, which includes AI help for summarising cases and finding information.",
      "What you can use depends on the licences you buy.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Covers", "Cases, knowledge base, routing, SLAs, reporting"],
      ["Agent app", "Copilot Service workspace"],
    ],
    source: "https://learn.microsoft.com/dynamics365/customer-service/implement/overview",
  },
  "dynamics-365-finance": {
    quickAnswer: "Dynamics 365 Finance is Microsoft's finance application for larger organisations, bought by finance teams that outgrow entry-level accounting software.",
    whatIs: [
      "Microsoft's training material lists general ledger, cash and bank management, tax, accounts payable and receivable, credit and collections, budgeting, fixed assets and cost accounting.",
      "Each legal entity has a ledger with its own chart of accounts, calendar and accounting currency.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Covers", "General ledger, AP, AR, tax, budgeting, fixed assets"],
    ],
    source: "https://learn.microsoft.com/training/modules/get-started-financial-management-dyn365-finance/",
  },
  "windows-server-rds-cal-user": {
    quickAnswer: "A Windows Server RDS User CAL lets a named user connect to Remote Desktop Services sessions, bought by businesses that run remote desktops for staff.",
    whatIs: [
      "A Remote Desktop Services CAL is needed on top of the Windows Server licence for each user or device that connects to a session host.",
      "A user CAL is tied to a user in Active Directory. Microsoft notes it cannot be revoked and that the system does not warn you if you over-allocate.",
      "There is a 120-day grace period, and a 2025 CAL works with a 2025 session host.",
    ],
    facts: [
      ["Licensed per", "User, tied to an Active Directory account"],
      ["Grace period", "120 days"],
      ["Version match", "A 2025 CAL works with a 2025 session host"],
    ],
    source: LEARN_RDS,
  },
  "windows-server-rds-cal-device": {
    quickAnswer: "A Windows Server RDS Device CAL lets one device connect to Remote Desktop Services sessions, bought by businesses where many staff share a PC or terminal.",
    whatIs: [
      "A Remote Desktop Services CAL is needed on top of the Windows Server licence for each user or device that connects to a session host.",
      "A device CAL is assigned to a physical device. Microsoft says up to 20% of assigned device CALs can be revoked.",
      "There is a 120-day grace period, and a 2025 CAL works with a 2025 session host.",
    ],
    facts: [
      ["Licensed per", "Device"],
      ["Revocation", "Up to 20% of assigned CALs"],
      ["Grace period", "120 days"],
    ],
    source: LEARN_RDS,
  },
  "power-automate-premium": {
    quickAnswer: "Power Automate Premium is Microsoft's per-user plan for building automations, bought by teams that automate work across business systems.",
    whatIs: [
      "Power Automate Premium is licensed per user. It covers cloud flows using standard, premium and custom connectors, and attended robotic process automation.",
      "It also includes process mining and AI Builder credits. Unattended automation needs a separate Process licence, according to Microsoft.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Includes", "Cloud flows, attended RPA, process mining, AI Builder credits"],
      ["Not included", "Unattended RPA needs a Process licence"],
    ],
    source: "https://learn.microsoft.com/power-platform/admin/power-automate-licensing/types",
  },
  "sql-server-2022-user-cal": {
    quickAnswer: "A SQL Server 2022 User CAL lets one named user access a SQL Server 2022 Standard server licensed under the Server + CAL model.",
    whatIs: [
      "Under the Server + CAL model for SQL Server 2022 Standard, you license the server and then add a CAL for each user or device that connects.",
      "Microsoft states that Enterprise edition is licensed per core only, so CALs do not apply to it.",
    ],
    facts: [
      ["Licensed per", "User"],
      ["Applies to", "SQL Server 2022 Standard under Server + CAL"],
      ["Not for", "Enterprise edition, which is per-core only"],
    ],
    source: LEARN_SQL,
  },
  "sql-server-2022-device-cal": {
    quickAnswer: "A SQL Server 2022 Device CAL lets one device access a SQL Server 2022 Standard server licensed under the Server + CAL model.",
    whatIs: [
      "Under the Server + CAL model for SQL Server 2022 Standard, you license the server and then add a CAL for each user or device that connects.",
      "Microsoft states that Enterprise edition is licensed per core only, so CALs do not apply to it.",
    ],
    facts: [
      ["Licensed per", "Device"],
      ["Applies to", "SQL Server 2022 Standard under Server + CAL"],
      ["Not for", "Enterprise edition, which is per-core only"],
    ],
    source: LEARN_SQL,
  },
  "microsoft-visio-standard-2024": {
    quickAnswer: "Visio Standard 2024 is Microsoft's one-time-purchase diagramming app, bought by offices that want flowcharts and diagrams without a subscription.",
    whatIs: [
      "Microsoft lists Visio LTSC Standard 2024 as a one-time purchase through a volume licensing agreement. It installs with the Office Deployment Tool using Click-to-Run.",
      "It receives monthly security and quality updates but no new features, and Microsoft gives it five years of mainstream support with no extended support.",
    ],
    facts: [
      ["Licence", "One-time purchase, volume licensing"],
      ["Updates", "Security and quality only, no new features"],
      ["Support", "Five years mainstream, no extended support"],
    ],
    source: LEARN_LTSC,
  },
  "microsoft-project-standard-2024": {
    quickAnswer: "Project Standard 2024 is Microsoft's one-time-purchase project scheduling app, bought by teams that plan projects on a PC without a subscription.",
    whatIs: [
      "Microsoft lists Project Standard 2024 as a one-time purchase through a volume licensing agreement.",
      "It receives monthly security and quality updates but no new features, and Microsoft gives it five years of mainstream support with no extended support.",
    ],
    facts: [
      ["Licence", "One-time purchase, volume licensing"],
      ["Updates", "Security and quality only, no new features"],
      ["Support", "Five years mainstream, no extended support"],
    ],
    source: LEARN_LTSC,
  },
};

/**
 * Other licence options for the same family that are kept out of search. The indexed page points to them,
 * so a buyer who needs the add-on or variant can still find it. Each target stays live at its own address.
 */
export const PRODUCT_POINTERS: Record<string, Array<{ slug: string; label: string }>> = {
  "microsoft-defender-for-office-365-plan-2": [{ slug: "defender-for-office-365-p2-add-on", label: "Defender for Office 365 P2 add-on" }],
  "microsoft-entra-id-p1": [{ slug: "microsoft-entra-id-f2", label: "Microsoft Entra ID F2" }],
  "microsoft-entra-id-p2": [{ slug: "entra-p2-add-on", label: "Entra P2 add-on" }],
  "microsoft-intune-plan-1": [
    { slug: "microsoft-intune-plan-1-device", label: "Intune Plan 1 Device" },
    { slug: "microsoft-intune-plan-1-storage-add-on", label: "Intune Plan 1 Storage Add-On" },
  ],
};
