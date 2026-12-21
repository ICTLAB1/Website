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
  fortiweb: {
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
  fortiadc: {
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
  fortivoice: {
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
  fortiddos: {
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
  fortimail: {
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
  fortisandbox: {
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
  fortiauthenticator: {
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
  fortianalyzer: {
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
  "forticam-fortirecorder": {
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
  fortiswitch: {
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
