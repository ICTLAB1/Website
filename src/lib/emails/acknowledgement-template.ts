/**
 * The automatic reply a visitor gets when they raise an enquiry, a requirement
 * or send a message.
 *
 * Pure on purpose: it is handed everything it shows and touches no database,
 * environment or mailer, so it can be previewed, tested and reused by each of
 * the three places that send an acknowledgement. Tables and inline styles only,
 * because Outlook ignores most of modern CSS.
 *
 * The one commitment in it, a reply within 24 hours, is the business's own
 * decision and is a parameter, so changing it is one value and not a hunt
 * through the markup.
 */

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
  company: { name: string; legalName: string; tagline: string; url: string; logoUrl: string | null; address: string | null };
  contact: { email: string | null; phone: string | null };
  /** Standards and partner statuses the business holds, as printed on the site. */
  credentials: string[];
  offices?: string;
};

const NAVY = "#0b2147";
const ACCENT = "#a64608";
const INK = "#2f2a25";
const MUTED = "#6b6259";
const RULE = "#e3ded6";
const TINT = "#f6f4f0";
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

const WHAT_WE_DO: Array<[string, string]> = [
  ["Software licensing", "Microsoft, Adobe, Autodesk and other publishers, licensed correctly for your organisation."],
  ["IT hardware", "Laptops, desktops, servers, storage and networking from established manufacturers."],
  ["Cloud and security", "Microsoft 365 and Azure, backup and recovery, firewalls and endpoint protection."],
  ["Managed IT services", "Deployment, migration and ongoing support, so what you buy keeps working."],
];

function hoursLabel(hours: number): string {
  return hours === 24 ? "24 hours" : `${hours} hours`;
}

export function renderAcknowledgementHtml(input: AckInput): string {
  const copy = COPY[input.kind];
  const hours = input.replyWithinHours ?? 24;
  const details = (input.details ?? []).filter((pair): pair is [string, string] => Boolean(pair[1]));
  const first = input.name.trim().split(/\s+/)[0] || "there";
  const preheader = `We have received your ${input.kind === "message" ? "message" : input.kind}. Our team will contact you within ${hoursLabel(hours)}. Reference ${input.reference}.`;

  const logo = input.company.logoUrl
    ? `<img src="${esc(input.company.logoUrl)}" width="168" alt="${esc(input.company.name)}" style="display:block;border:0;outline:none;height:auto;max-width:168px">`
    : `<span style="font-size:20px;font-weight:700;color:${NAVY};letter-spacing:.02em">${esc(input.company.name)}</span>`;

  const askBlock =
    (input.lines && input.lines.length > 0) || details.length > 0 || input.message
      ? `<tr><td class="px" style="padding:26px 32px 0">
    <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${MUTED};font-weight:700;padding-bottom:10px">${esc(copy.ask)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${RULE};border-radius:6px;border-collapse:separate">
      ${(input.lines ?? [])
        .map(
          (line, i) => `<tr>
        <td style="padding:11px 16px;${i > 0 ? `border-top:1px solid ${RULE};` : ""}background:${i % 2 ? TINT : "#ffffff"}">
          <div style="font-size:14px;font-weight:600;color:${NAVY};line-height:1.4">${esc(line.name)}</div>
          ${line.sku ? `<div style="font-size:11px;color:${MUTED};font-family:Consolas,Menlo,monospace;margin-top:3px">${esc(line.sku)}</div>` : ""}
        </td>
        <td align="right" style="padding:11px 16px;white-space:nowrap;${i > 0 ? `border-top:1px solid ${RULE};` : ""}background:${i % 2 ? TINT : "#ffffff"}">${line.quantity ? `<span style="font-size:12px;color:${MUTED}">Qty</span> <span style="font-size:14px;font-weight:700;color:${NAVY}">${line.quantity}</span>` : ""}</td>
      </tr>`,
        )
        .join("")}
      ${
        input.message
          ? `<tr><td colspan="2" style="padding:14px 16px;font-size:14px;color:${INK};line-height:1.6;white-space:pre-line">${esc(input.message.length > 600 ? `${input.message.slice(0, 600)}…` : input.message)}</td></tr>`
          : ""
      }
      ${details
        .map(
          ([label, value], i) => `<tr>
        <td style="padding:9px 16px;font-size:12px;color:${MUTED};width:38%;border-top:${i === 0 && !(input.lines?.length || input.message) ? "0" : `1px solid ${RULE}`}">${esc(label)}</td>
        <td style="padding:9px 16px;font-size:13px;color:${NAVY};font-weight:600;border-top:${i === 0 && !(input.lines?.length || input.message) ? "0" : `1px solid ${RULE}`}">${esc(value)}</td>
      </tr>`,
        )
        .join("")}
    </table>
  </td></tr>`
      : "";

  const contactBits = [
    input.contact.email ? `<a href="mailto:${esc(input.contact.email)}" style="color:${NAVY};font-weight:600;text-decoration:none">${esc(input.contact.email)}</a>` : null,
    input.contact.phone ? `<a href="tel:${esc(input.contact.phone.replace(/[^+\d]/g, ""))}" style="color:${NAVY};font-weight:600;text-decoration:none">${esc(input.contact.phone)}</a>` : null,
  ].filter(Boolean);

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
<title>${esc(copy.subject(input.reference))}</title>
<style>
  @media only screen and (max-width:620px){
    .px{padding-left:20px !important;padding-right:20px !important}
    .stack{display:block !important;width:100% !important}
    .h1{font-size:22px !important}
    .big{font-size:40px !important}
  }
</style></head>
<body style="margin:0;padding:0;background:${TINT};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${TINT}">${esc(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${TINT};padding:24px 10px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid ${RULE};border-radius:8px;border-collapse:separate;overflow:hidden;font-family:'Segoe UI',Helvetica,Arial,sans-serif">

  <tr><td class="px" style="padding:20px 32px;background:#ffffff;border-bottom:1px solid ${RULE}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td valign="middle">${logo}</td>
      <td valign="middle" align="right" style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${MUTED};font-weight:700">Ref&nbsp;${esc(input.reference)}</td>
    </tr></table>
  </td></tr>

  <tr><td class="px" style="padding:34px 32px 30px;background:${NAVY}">
    <div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#f0b98a;font-weight:700">${esc(copy.label)}</div>
    <div class="h1" style="font-size:26px;line-height:1.25;color:#ffffff;font-weight:700;margin-top:10px">${esc(copy.heading(first))}</div>
    <div style="font-size:15px;line-height:1.65;color:#d6dff0;margin-top:12px">${esc(copy.lead)}</div>
  </td></tr>

  <tr><td class="px" style="padding:0 32px;background:${PANEL};border-bottom:1px solid ${RULE}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td class="stack" valign="middle" style="padding:22px 0;width:150px">
        <div class="big" style="font-size:46px;line-height:1;font-weight:700;color:${ACCENT};letter-spacing:-.02em">${hours}<span style="font-size:20px;letter-spacing:0;margin-left:4px">hrs</span></div>
      </td>
      <td class="stack" valign="middle" style="padding:22px 0">
        <div style="font-size:16px;font-weight:700;color:${NAVY};line-height:1.35">We will contact you within ${hoursLabel(hours)}.</div>
        <div style="font-size:13px;color:${INK};line-height:1.6;margin-top:4px">A member of our team will reach out to you at this email address${input.contact.phone ? ", or by phone if you gave us a number" : ""}.</div>
      </td>
    </tr></table>
  </td></tr>

  ${askBlock}

  <tr><td class="px" style="padding:26px 32px 0">
    <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${MUTED};font-weight:700;padding-bottom:12px">What happens next</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${NEXT[input.kind]
        .map(
          (step, i) => `<tr>
        <td valign="top" width="30" style="padding:0 0 12px"><div style="width:22px;height:22px;border-radius:11px;background:${NAVY};color:#ffffff;font-size:12px;font-weight:700;text-align:center;line-height:22px">${i + 1}</div></td>
        <td valign="top" style="padding:1px 0 12px 8px;font-size:14px;color:${INK};line-height:1.6">${esc(step)}</td>
      </tr>`,
        )
        .join("")}
    </table>
  </td></tr>

  ${
    input.trackUrl
      ? `<tr><td class="px" style="padding:6px 32px 0"><a href="${esc(input.trackUrl)}" style="display:inline-block;background:${ACCENT};color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:5px;font-size:14px;font-weight:700">Follow this in your account</a></td></tr>`
      : ""
  }

  <tr><td class="px" style="padding:30px 32px 0">
    <div style="border-top:1px solid ${RULE}"></div>
  </td></tr>

  <tr><td class="px" style="padding:24px 32px 0">
    <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${MUTED};font-weight:700">About ${esc(input.company.name)}</div>
    <div style="font-size:17px;font-weight:700;color:${NAVY};line-height:1.35;margin-top:8px">${esc(input.company.tagline)}</div>
    <p style="font-size:14px;color:${INK};line-height:1.7;margin:10px 0 0">We are an enterprise technology partner: software licensing, IT hardware, cloud and IT solutions from the publishers and manufacturers your organisation already relies on, consolidated into a single procurement relationship. One team, one point of contact, and written quotations you can take straight to your finance department.</p>
  </td></tr>

  <tr><td class="px" style="padding:18px 32px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${[0, 2]
        .map(
          (start) => `<tr>${WHAT_WE_DO.slice(start, start + 2)
            .map(
              ([title, body]) => `<td class="stack" valign="top" width="50%" style="padding:0 8px 12px 0">
        <div style="background:${TINT};border-radius:6px;padding:13px 14px">
          <div style="font-size:13px;font-weight:700;color:${NAVY}">${esc(title)}</div>
          <div style="font-size:12px;color:${INK};line-height:1.55;margin-top:4px">${esc(body)}</div>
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
      ? `<tr><td class="px" style="padding:4px 32px 0">
    <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${MUTED};font-weight:700;padding-bottom:8px">Standards and partnerships</div>
    <div style="font-size:12px;color:${NAVY};line-height:2.1">${input.credentials
      .map((c) => `<span style="display:inline-block;border:1px solid ${RULE};border-radius:12px;padding:0 10px;margin:0 6px 0 0;white-space:nowrap">${esc(c)}</span>`)
      .join("")}</div>
  </td></tr>`
      : ""
  }

  <tr><td class="px" style="padding:26px 32px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${TINT};border-radius:6px">
      <tr><td style="padding:16px 18px">
        <div style="font-size:14px;font-weight:700;color:${NAVY}">Something to add?</div>
        <div style="font-size:13px;color:${INK};line-height:1.7;margin-top:4px">Just reply to this email and it goes straight to our team. Please keep the reference <strong>${esc(input.reference)}</strong> in the subject.${contactBits.length ? `<br>${contactBits.join(" &nbsp;&middot;&nbsp; ")}` : ""}</div>
      </td></tr>
    </table>
  </td></tr>

  <tr><td class="px" style="padding:26px 32px 28px">
    <div style="font-size:11px;color:${MUTED};line-height:1.7;border-top:1px solid ${RULE};padding-top:16px">
      This is an automatic acknowledgement that your ${input.kind === "message" ? "message" : input.kind} reached us. It is not a quotation, and no price or order is committed until we send one in writing.<br>
      <strong style="color:${INK}">${esc(input.company.legalName)}</strong>${input.offices ? ` &middot; ${esc(input.offices)}` : ""}${input.company.address ? `<br>${esc(input.company.address)}` : ""}<br>
      <a href="${esc(input.company.url)}" style="color:${NAVY}">${esc(input.company.url.replace(/^https?:\/\//, ""))}</a>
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
    "Software licensing, IT hardware, cloud and IT solutions from the publishers and manufacturers you already rely on, consolidated into a single procurement relationship.",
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
