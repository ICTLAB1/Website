/**
 * The automatic reply a visitor gets when they raise an enquiry, a requirement
 * or send a message.
 *
 * Pure on purpose: it is handed everything it shows and touches no database,
 * environment or mailer, so it can be previewed, tested and reused by each of
 * the three places that send an acknowledgement. Tables and inline styles only,
 * because Outlook ignores most of modern CSS.
 *
 * The one commitment in it, a reply within one working day, is the business's own
 * decision and is a parameter, so changing it is one value and not a hunt
 * through the markup.
 */

import { UAE_ORIGIN } from "@/lib/region";

export type AckKind = "enquiry" | "requirement" | "message";

export type AckInput = {
  kind: AckKind;
  name: string;
  reference: string;
  /** What they asked for, itemised, when there is a list. */
  lines?: Array<{ name: string; sku?: string | null; quantity?: number | null }>;
  /** Label and value pairs; a null value is left out. */
  details?: Array<[string, string | null | undefined]>;
  /** Their own words, when it was a free-text message. */
  message?: string | null;
  /** Where to follow it, only when this person has an account. */
  trackUrl?: string | null;
  /** The answer promise, in hours. */
  replyWithinHours?: number;
  /** `logoUrl` is the white-on-transparent logo, which sits on the navy header and stays legible when a mail app darkens the message. */
  company: { name: string; legalName: string; tagline: string; url: string; logoUrl: string | null; address: string | null };
  contact: { email: string | null; phone: string | null };
  /** Standards and partner statuses the business holds, as printed on the site. */
  credentials: string[];
  offices?: string;
  /** The date received, already formatted for the reader. */
  receivedOn?: string;
};

const NAVY = "#0b2147";
const ACCENT = "#a64608";
const INK = "#2f2a25";
const MUTED = "#6b6259";
const RULE = "#e3ded6";
const PANEL = "#eef2f9";

const esc = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const COPY: Record<AckKind, { label: string; heading: (name: string) => string; lead: string; subject: (ref: string) => string; ask: string }> = {
  enquiry: {
    label: "Enquiry received",
    heading: (n) => `Thank you, ${n}. We have your enquiry.`,
    lead: "Your enquiry has reached our sales team. We read every one personally, and we will come back to you with a clear, written answer.",
    subject: (r) => `We have received your enquiry (${r})`,
    ask: "What you asked us for",
  },
  requirement: {
    label: "Requirement received",
    heading: (n) => `Thank you, ${n}. We have your requirement.`,
    lead: "Your requirement has reached our team. We will review it against current publisher pricing and come back to you with options and a written quotation.",
    subject: (r) => `We have received your requirement (${r})`,
    ask: "What you asked us for",
  },
  message: {
    label: "Message received",
    heading: (n) => `Thank you, ${n}. We have your message.`,
    lead: "Your message has reached our team, and the right person will reply to you directly.",
    subject: (r) => `We have received your message (${r})`,
    ask: "Your message",
  },
};

export function acknowledgementSubject(kind: AckKind, reference: string): string {
  return COPY[kind].subject(reference);
}

const NEXT: Record<AckKind, string[]> = {
  enquiry: [
    "A member of our sales team reads your enquiry and checks current publisher pricing.",
    "We contact you, usually to confirm a detail or two so the quotation is right first time.",
    "You receive an itemised written quotation, with taxes shown separately.",
  ],
  requirement: [
    "A specialist reviews your requirement and checks availability and current pricing.",
    "We contact you to confirm anything that needs clarifying, so nothing is assumed.",
    "You receive options and an itemised written quotation. Nothing is ordered or charged at this stage.",
  ],
  message: [
    "Your message is routed to the person best placed to answer it.",
    "They reply to you at this email address.",
  ],
};

export const WHAT_WE_DO: Array<[string, string]> = [
  ["Software licensing", "Microsoft, Adobe, Autodesk and other publishers, licensed correctly for your organisation."],
  ["IT hardware", "Laptops, desktops, servers, storage and networking from established manufacturers."],
  ["Cloud and security", "Microsoft 365 and Azure, backup and recovery, firewalls and endpoint protection."],
  ["Managed IT services", "Deployment, migration and ongoing support, so what you buy keeps working."],
];

/** The UAE site sells no hardware: its emails describe the same business without that line. */
export const WHAT_WE_DO_UAE: Array<[string, string]> = [
  WHAT_WE_DO[0]!,
  ["One written quotation", "Software from several publishers on a single quotation, with one point of contact."],
  WHAT_WE_DO[2]!,
  WHAT_WE_DO[3]!,
];

export const ABOUT_UAE =
  "is an enterprise software licensing and IT solutions partner. We supply software licensing and cloud and IT solutions from the publishers your organisation already relies on, with one team, one point of contact and written quotations you can take straight to your finance department.";

const isUaeCompany = (url: string) => url === UAE_ORIGIN;

function hoursLabel(hours: number): string {
  return hours === 24 ? "one working day" : `${hours} hours`;
}

export function renderAcknowledgementHtml(input: AckInput): string {
  const copy = COPY[input.kind];
  const hours = input.replyWithinHours ?? 24;
  const details = (input.details ?? []).filter((pair): pair is [string, string] => Boolean(pair[1]));
  const first = input.name.trim().split(/\s+/)[0] || "there";
  const noun = input.kind === "message" ? "message" : input.kind;
  const preheader = `We have received your ${noun}. Our team will contact you within ${hoursLabel(hours)}. Reference ${input.reference}.`;
  const SERIF = "Georgia,'Times New Roman',serif";
  const SANS = "'Segoe UI',Helvetica,Arial,sans-serif";

  const logo = input.company.logoUrl
    ? `<img src="${esc(input.company.logoUrl)}" width="176" alt="${esc(input.company.name)}" style="display:block;border:0;outline:none;height:auto;width:176px;max-width:176px;color:#ffffff;font-size:22px;font-weight:700">`
    : `<span style="font-family:${SERIF};font-size:24px;font-weight:700;color:#ffffff">${esc(input.company.name)}</span>`;

  const label = (text: string, color = MUTED) => `<div style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:${color};font-weight:700">${esc(text)}</div>`;

  const summary =
    (input.lines && input.lines.length > 0) || details.length > 0 || input.message
      ? `<tr><td class="px" style="padding:34px 36px 0">
    ${label(copy.ask)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-top:2px solid ${NAVY};border-collapse:collapse">
      ${(input.lines ?? [])
        .map(
          (line) => `<tr>
        <td style="padding:13px 0;border-bottom:1px solid ${RULE}">
          <div style="font-size:14px;font-weight:600;color:${NAVY};line-height:1.4">${esc(line.name)}</div>
          ${line.sku ? `<div style="font-size:11px;color:${MUTED};font-family:Consolas,Menlo,monospace;margin-top:3px">${esc(line.sku)}</div>` : ""}
        </td>
        <td align="right" valign="top" style="padding:13px 0;border-bottom:1px solid ${RULE};white-space:nowrap">${line.quantity ? `<span style="font-size:11px;color:${MUTED};letter-spacing:.06em;text-transform:uppercase">Qty</span>&nbsp;<span style="font-family:${SERIF};font-size:18px;font-weight:700;color:${NAVY}">${line.quantity}</span>` : ""}</td>
      </tr>`,
        )
        .join("")}
      ${input.message ? `<tr><td colspan="2" style="padding:14px 0;border-bottom:1px solid ${RULE};font-size:14px;color:${INK};line-height:1.65;white-space:pre-line;font-style:italic">${esc(input.message.length > 600 ? `${input.message.slice(0, 600)}…` : input.message)}</td></tr>` : ""}
      ${details
        .map(
          ([k, v]) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid ${RULE};font-size:12px;color:${MUTED};width:38%">${esc(k)}</td>
        <td align="right" style="padding:9px 0;border-bottom:1px solid ${RULE};font-size:13px;color:${NAVY};font-weight:600">${esc(v)}</td>
      </tr>`,
        )
        .join("")}
    </table>
  </td></tr>`
      : "";

  // Where this stands. The first step is done; the second is under way; the time promise sits on the third.
  const stages: Array<{ title: string; note: string; state: "done" | "now" | "next" }> = [
    { title: `${input.kind === "message" ? "Message" : input.kind === "enquiry" ? "Enquiry" : "Requirement"} received`, note: "Logged against your reference.", state: "done" },
    { title: "Reviewed by our team", note: NEXT[input.kind][0]!, state: "now" },
    { title: `We contact you within ${hoursLabel(hours)}`, note: NEXT[input.kind][1]!, state: "next" },
    ...(NEXT[input.kind][2] ? [{ title: input.kind === "message" ? "Your answer" : "Written quotation", note: NEXT[input.kind][2]!, state: "next" as const }] : []),
  ];
  const timeline = stages
    .map((st, i) => {
      const last = i === stages.length - 1;
      const dot =
        st.state === "done"
          ? `<div style="width:24px;height:24px;border-radius:12px;background:${NAVY};color:#ffffff;font-size:13px;font-weight:700;text-align:center;line-height:24px">&#10003;</div>`
          : st.state === "now"
            ? `<div style="width:20px;height:20px;border-radius:12px;border:2px solid ${ACCENT};background:#ffffff;margin:0 0 0 0"></div>`
            : `<div style="width:20px;height:20px;border-radius:12px;border:2px solid ${RULE};background:#ffffff"></div>`;
      return `<tr>
        <td valign="top" width="34" align="center" style="padding:0">
          <table role="presentation" cellpadding="0" cellspacing="0" width="24"><tr><td align="center" valign="top" style="height:26px">${dot}</td></tr>${last ? "" : `<tr><td align="center" style="height:34px"><div style="width:2px;height:34px;background:${st.state === "done" ? NAVY : RULE};margin:0 auto"></div></td></tr>`}</table>
        </td>
        <td valign="top" style="padding:0 0 ${last ? 0 : 0}px 12px">
          <div style="font-size:14px;font-weight:700;color:${st.state === "next" ? INK : NAVY};line-height:1.35;padding-top:2px">${esc(st.title)}${st.state === "now" ? ` <span style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:${ACCENT};font-weight:700;margin-left:6px">In progress</span>` : ""}</div>
          <div style="font-size:13px;color:${MUTED};line-height:1.55;margin-top:2px;padding-bottom:${last ? 0 : 14}px">${esc(st.note)}</div>
        </td>
      </tr>`;
    })
    .join("");

  const contactCells = [
    input.contact.email ? [`Email`, `<a href="mailto:${esc(input.contact.email)}" style="color:${NAVY};text-decoration:none;font-weight:600">${esc(input.contact.email)}</a>`] : null,
    input.contact.phone ? [`Phone`, `<a href="tel:${esc(input.contact.phone.replace(/[^+\d]/g, ""))}" style="color:${NAVY};text-decoration:none;font-weight:600">${esc(input.contact.phone)}</a>`] : null,
  ].filter((c): c is [string, string] => c !== null);

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
<title>${esc(copy.subject(input.reference))}</title>
<style>
  @media only screen and (max-width:620px){
    .px{padding-left:22px !important;padding-right:22px !important}
    .stack{display:block !important;width:100% !important;box-sizing:border-box;border-left:0 !important}
    .h1{font-size:26px !important}
    .barcell{padding:14px 22px !important;border-top:1px solid #243a63 !important}
  }
</style></head>
<body style="margin:0;padding:0;background:#e9edf3;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#e9edf3">${esc(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9edf3;padding:28px 10px">
<tr><td align="center">
<table role="presentation" width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#ffffff;border-collapse:separate;border-radius:4px;overflow:hidden;font-family:${SANS};box-shadow:0 1px 3px rgba(11,33,71,.12)">

  <tr><td style="height:5px;line-height:5px;font-size:0;background:${ACCENT}">&nbsp;</td></tr>

  <tr><td class="px" style="padding:24px 36px;background:${NAVY}" bgcolor="${NAVY}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td valign="middle">${logo}</td>
      <td valign="middle" align="right">${label("Confirmation of receipt", "#a9b9d6")}</td>
    </tr></table>
  </td></tr>

  <tr><td class="px" style="padding:30px 36px 34px">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="width:34px;height:34px;border-radius:17px;background:${NAVY};color:#ffffff;font-size:17px;font-weight:700;text-align:center;line-height:34px">&#10003;</td>
      <td style="padding-left:12px">${label(copy.label, ACCENT)}</td>
    </tr></table>
    <div class="h1" style="font-family:${SERIF};font-size:32px;line-height:1.2;color:${NAVY};font-weight:700;margin-top:20px">${esc(copy.heading(first))}</div>
    <div style="font-size:15px;line-height:1.7;color:${INK};margin-top:14px">${esc(copy.lead)}</div>
  </td></tr>

  <tr><td style="background:${NAVY}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td class="stack barcell" valign="top" style="padding:20px 0 20px 36px;width:34%">
        ${label("Reference", "#8fa3c7")}
        <div style="font-family:Consolas,Menlo,monospace;font-size:14px;color:#ffffff;font-weight:700;margin-top:6px;letter-spacing:.02em">${esc(input.reference)}</div>
      </td>
      <td class="stack barcell" valign="top" style="padding:20px 14px;border-left:1px solid #243a63;width:38%;background:#0e2a5a">
        ${label("We will contact you", "#f0b98a")}
        <div style="font-family:${SERIF};font-size:19px;color:#ffffff;font-weight:700;margin-top:5px;line-height:1.2">Within ${hoursLabel(hours)}</div>
      </td>
      <td class="stack barcell" valign="top" style="padding:20px 36px 20px 18px;border-left:1px solid #243a63">
        ${label("Received", "#8fa3c7")}
        <div style="font-size:14px;color:#ffffff;font-weight:600;margin-top:6px">${esc(input.receivedOn ?? "Today")}</div>
      </td>
    </tr></table>
  </td></tr>

  ${summary}

  <tr><td class="px" style="padding:34px 36px 0">
    ${label("Where things stand")}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px">${timeline}</table>
  </td></tr>

  ${
    input.trackUrl
      ? `<tr><td class="px" style="padding:24px 36px 0"><a href="${esc(input.trackUrl)}" style="display:inline-block;background:${ACCENT};color:#ffffff;text-decoration:none;padding:13px 24px;border-radius:3px;font-size:14px;font-weight:700;letter-spacing:.02em">Follow this in your account &rarr;</a></td></tr>`
      : ""
  }

  <tr><td class="px" style="padding:38px 36px 0"><div style="border-top:1px solid ${RULE}"></div></td></tr>

  <tr><td class="px" style="padding:30px 36px 0">
    ${label(`Who we are`, ACCENT)}
    <div style="font-family:${SERIF};font-size:21px;line-height:1.35;color:${NAVY};font-weight:700;margin-top:10px">${esc(input.company.tagline)}</div>
    <p style="font-size:14px;color:${INK};line-height:1.75;margin:12px 0 0">${esc(input.company.name)} ${isUaeCompany(input.company.url) ? ABOUT_UAE : "is an enterprise technology partner. We supply software licensing, IT hardware, and cloud and IT solutions from the publishers and manufacturers your organisation already relies on, consolidated into a single procurement relationship: one team, one point of contact, and written quotations you can take straight to your finance department."}</p>
  </td></tr>

  <tr><td class="px" style="padding:22px 36px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${[0, 2]
        .map(
          (start) => `<tr>${(isUaeCompany(input.company.url) ? WHAT_WE_DO_UAE : WHAT_WE_DO).slice(start, start + 2)
            .map(
              ([title, body], j) => `<td class="stack" valign="top" width="50%" style="padding:0 ${j === 0 ? "14px" : "0"} 18px 0">
        <div style="border-top:2px solid ${ACCENT};padding-top:10px">
          <div style="font-size:13px;font-weight:700;color:${NAVY}">${esc(title)}</div>
          <div style="font-size:12px;color:${MUTED};line-height:1.6;margin-top:4px">${esc(body)}</div>
        </div>
      </td>`,
            )
            .join("")}</tr>`,
        )
        .join("")}
    </table>
  </td></tr>

  ${
    input.credentials.length > 0
      ? `<tr><td class="px" style="padding:6px 36px 0">
    <div style="background:${PANEL};border-radius:3px;padding:14px 16px">
      ${label("Certified and accredited")}
      <div style="font-size:12px;color:${NAVY};line-height:1.9;margin-top:6px;font-weight:600">${input.credentials.map((c) => esc(c)).join(" &nbsp;<span style=\"color:" + ACCENT + "\">&bull;</span>&nbsp; ")}</div>
    </div>
  </td></tr>`
      : ""
  }

  <tr><td class="px" style="padding:30px 36px 32px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${RULE};border-radius:4px;border-collapse:separate">
      <tr><td style="padding:18px 20px">
        <div style="font-family:${SERIF};font-size:17px;font-weight:700;color:${NAVY}">Something to add?</div>
        <div style="font-size:13px;color:${INK};line-height:1.7;margin-top:4px">Reply to this email and it goes straight to our team. Please keep <strong>${esc(input.reference)}</strong> in the subject.</div>
        ${
          contactCells.length
            ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr>${contactCells
                .map(([k, v]) => `<td style="padding:0 24px 8px 0;font-size:13px;white-space:nowrap"><div style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:${MUTED};font-weight:700;margin-bottom:2px">${esc(k)}</div>${v}</td>`)
                .join("")}</tr></table>`
            : ""
        }
      </td></tr>
    </table>
  </td></tr>

  <tr><td class="px" style="padding:24px 36px 26px;background:${NAVY}">
    <div style="font-size:11px;color:#a9b9d6;line-height:1.75">
      This is an automatic acknowledgement that your ${noun} reached us. It is not a quotation, and no price or order is committed until we send one in writing.
    </div>
    <div style="font-size:11px;color:#a9b9d6;line-height:1.75;margin-top:12px;border-top:1px solid #243a63;padding-top:12px">
      <strong style="color:#ffffff">${esc(input.company.legalName)}</strong>${input.offices ? ` &nbsp;&bull;&nbsp; ${esc(input.offices)}` : ""}${input.company.address ? `<br>${esc(input.company.address)}` : ""}<br>
      <a href="${esc(input.company.url)}" style="color:#ffffff">${esc(input.company.url.replace(/^https?:\/\//, ""))}</a>
    </div>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}

export function renderAcknowledgementText(input: AckInput): string {
  const copy = COPY[input.kind];
  const hours = input.replyWithinHours ?? 24;
  const details = (input.details ?? []).filter((pair): pair is [string, string] => Boolean(pair[1]));
  const first = input.name.trim().split(/\s+/)[0] || "there";
  return [
    copy.heading(first),
    "",
    copy.lead,
    "",
    `We will contact you within ${hoursLabel(hours)}.`,
    `Your reference: ${input.reference}`,
    "",
    ...((input.lines ?? []).length > 0 ? [`${copy.ask}:`, ...(input.lines ?? []).map((l) => `  - ${l.name}${l.sku ? ` (${l.sku})` : ""}${l.quantity ? `, quantity ${l.quantity}` : ""}`), ""] : []),
    ...(input.message ? [`${copy.ask}:`, input.message.slice(0, 600), ""] : []),
    ...(details.length > 0 ? [...details.map(([k, v]) => `${k}: ${v}`), ""] : []),
    "What happens next:",
    ...NEXT[input.kind].map((s, i) => `  ${i + 1}. ${s}`),
    "",
    input.trackUrl ? `Follow this in your account: ${input.trackUrl}` : "",
    input.trackUrl ? "" : "",
    `About ${input.company.name}`,
    input.company.tagline,
    isUaeCompany(input.company.url)
      ? "Software licensing, cloud and IT solutions from the publishers you already rely on, on one written quotation."
      : "Software licensing, IT hardware, cloud and IT solutions from the publishers and manufacturers you already rely on, consolidated into a single procurement relationship.",
    input.credentials.length > 0 ? `Standards and partnerships: ${input.credentials.join(", ")}` : "",
    "",
    "Something to add? Reply to this email and it goes straight to our team. Keep the reference in the subject.",
    [input.contact.email, input.contact.phone].filter(Boolean).join("  |  "),
    "",
    "This is an automatic acknowledgement. It is not a quotation, and no price or order is committed until we send one in writing.",
    input.company.legalName,
    input.company.url,
  ]
    .filter((line, i, all) => !(line === "" && all[i - 1] === ""))
    .join("\n");
}
