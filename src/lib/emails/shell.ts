import "server-only";
import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { ABOUT_UAE, WHAT_WE_DO, WHAT_WE_DO_UAE } from "@/lib/emails/acknowledgement-template";
import { appUrl } from "@/lib/env";
import { UAE_ORIGIN } from "@/lib/region";
import { escapeHtml } from "@/lib/mail";
import { currentCertifications } from "@/lib/queries/certifications";
import type { SiteConfig } from "@/lib/site-config";

/**
 * The shape every transactional email shares.
 *
 * A customer receives half a dozen of these across one purchase — ticket
 * raised, quotation sent, order confirmed, licences issued — and they should
 * look like they came from one company, and the same company that sent the
 * enquiry acknowledgement. This shell therefore uses that email's palette,
 * type, header, "who we are" block, accreditations and footer, so a customer
 * who has seen one has seen them all.
 *
 * Same email-client constraints as the quotation: tables and inline styles,
 * because Outlook ignores stylesheets and most of flexbox and grid.
 *
 * Built to arrive in the inbox rather than the junk folder. The levers the
 * message itself controls, all applied here:
 *   - a real text version alongside the HTML, never HTML alone;
 *   - mostly text, one small logo image with alt text, no tracking pixel, no
 *     link shorteners, and links only to this business's own domain;
 *   - a plain subject (the callers' business) and no capitals-and-exclamation
 *     marketing language anywhere in the copy;
 *   - a visible postal address and a plain statement of why the message was
 *     sent, which is what a bulk-mail filter looks for and a real
 *     correspondent always has;
 *   - a hidden preview line, so the inbox list shows a useful sentence
 *     instead of the first lines of the layout.
 * Sender authentication (SPF, DKIM, DMARC on the sending domain) is DNS, not
 * markup, and matters more than all of the above together.
 *
 * Every caller supplies both a text and an HTML form. The text is not a
 * formality — it is what a customer sees when their client refuses HTML, and
 * what appears in the log when mail is unconfigured.
 */

const INK = "#2f2a25";
const MUTED = "#6b6259";
const RULE = "#e3ded6";
const NAVY = "#0b2147";
const ACCENT = "#a64608";
const PANEL = "#eef2f9";
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "'Segoe UI',Helvetica,Arial,sans-serif";

export type EmailAction = { label: string; url: string };

/**
 * One row of an itemised table: a product, how many, and — when the message is
 * about money — what it comes to. `amount` is already formatted text, so this
 * file never decides a currency.
 */
export type EmailLine = { name: string; sku?: string | null; quantity?: number | null; amount?: string | null };

/** A label/value pair in the detail block. A null value is omitted entirely. */
export type EmailDetail = [label: string, value: string | null];

/** One row under the itemised table, e.g. "Total to pay". Text, already formatted. */
export type EmailTotal = { label: string; value: string; strong?: boolean };

export type EmailContent = {
  /** The one-line headline. Not repeated in the body. */
  heading: string;
  /** Addressed to a person when we know their name. */
  greetingName?: string | null;
  /** One paragraph per entry. */
  paragraphs: string[];
  /**
   * The sentence an inbox list shows next to the subject. Defaults to the first
   * paragraph, which is usually right; set it where that would be a greeting.
   */
  preheader?: string;
  /** A short status label above the headline, e.g. "Order received". */
  eyebrow?: string;
  /** An order, ticket or quotation number, shown in its own bar under the headline. */
  reference?: string;
  details?: EmailDetail[];
  /** Heading over `details`. Omitted, the block has none, as before. */
  detailsTitle?: string;
  /**
   * What the message is *about*, itemised.
   *
   * A reference and a paragraph tell somebody an email arrived. The list of
   * what they actually asked for is what lets them check it against what they
   * meant to ask for, before a quotation is built on it — which is the one
   * moment a mistake is still free to correct.
   */
  lines?: EmailLine[];
  /** Heading over `lines`. Defaults to "What you asked us for". */
  linesTitle?: string;
  /** Sub-totals and the total, under the itemised table. */
  totals?: EmailTotal[];
  /**
   * What happens next, in order.
   *
   * Numbered because "we will be in touch" is not information. Each step must
   * be something this business actually does; none of them may state a time
   * this business has not committed to.
   */
  steps?: string[];
  action?: EmailAction;
  /** Small print under the rule, after the details. */
  footnote?: string | null;
  /**
   * Certifications and partner designations to print, as the site prints them.
   * Loaded by `emailCredentials()`; absent means the strip is left out.
   */
  credentials?: string[];
};

/**
 * The accreditations the public site currently prints, as one list of labels.
 *
 * The same sources as the enquiry acknowledgement and the footer of the site:
 * certifications not yet expired, partner designations confirmed recently
 * enough to state. Anything unset is simply absent, never guessed. A failed
 * lookup returns nothing rather than throwing, because a missing strip must
 * never stop a customer being told their order arrived.
 */
export async function emailCredentials(): Promise<string[]> {
  try {
    const [certifications, partners] = await Promise.all([currentCertifications(), currentPartnerBadges()]);
    return [
      ...certifications.map((c) => c.standard),
      // A designation alone ("Solutions Partner") means nothing without the brand it belongs to.
      ...partners.map((p) => (p.label.toLowerCase().includes(p.name.toLowerCase()) ? p.label : `${p.name} ${p.label}`)),
    ];
  } catch {
    return [];
  }
}

function presentDetails(details: EmailDetail[] | undefined): Array<[string, string]> {
  return (details ?? []).filter((pair): pair is [string, string] => Boolean(pair[1]));
}

/**
 * The name to greet. People often type their own in capitals; greeting someone
 * "Hello ABHINAV," reads as shouting, so a name that is entirely upper case
 * is set in ordinary capitalisation and anything else is left exactly as typed.
 */
export function greetingFirstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] || "there";
  return first === first.toUpperCase() && /[A-Z]/.test(first) ? first.charAt(0) + first.slice(1).toLowerCase() : first;
}

export function renderEmailText(content: EmailContent, config: SiteConfig): string {
  const details = presentDetails(content.details);
  const contact = config.email.sales ?? config.email.support;

  return [
    content.eyebrow ? content.eyebrow.toUpperCase() : null,
    content.eyebrow ? "" : null,
    content.greetingName ? `Hello ${greetingFirstName(content.greetingName)},` : null,
    content.greetingName ? "" : null,
    content.heading,
    "",
    ...content.paragraphs.flatMap((paragraph) => [paragraph, ""]),
    content.reference ? `Reference: ${content.reference}` : null,
    content.reference ? "" : null,
    ...(content.lines && content.lines.length > 0
      ? [
          `${content.linesTitle ?? "What you asked us for"}:`,
          ...content.lines.map((line) => {
            const parts = [line.sku ? `(${line.sku})` : null, line.quantity ? `quantity ${line.quantity}` : null]
              .filter(Boolean)
              .join(" — ");
            return `  - ${line.name}${parts ? ` ${parts}` : ""}${line.amount ? `: ${line.amount}` : ""}`;
          }),
          ...(content.totals ?? []).map((t) => `  ${t.label}: ${t.value}`),
          "",
        ]
      : []),
    ...(content.steps && content.steps.length > 0
      ? ["What happens next:", ...content.steps.map((step, index) => `  ${index + 1}. ${step}`), ""]
      : []),
    ...(details.length > 0
      ? [content.detailsTitle ? `${content.detailsTitle}:` : null, ...details.map(([label, value]) => `${content.detailsTitle ? "  " : ""}${label}: ${value}`), ""]
      : []),
    content.action ? `${content.action.label}: ${content.action.url}` : null,
    content.action ? "" : null,
    content.footnote,
    content.footnote ? "" : null,
    "Kind regards,",
    `The ${config.tradingName} team`,
    "",
    "--",
    config.entityName,
    config.tagline,
    config.formattedAddress,
    contact ? `${contact} — reply to this email and it goes to our team.` : null,
    config.url ?? appUrl(),
  ]
    .filter((line): line is string => line !== null && line !== undefined)
    .join("\n");
}

export function renderEmailHtml(content: EmailContent, config: SiteConfig): string {
  const details = presentDetails(content.details);
  const contact = config.email.sales ?? config.email.support;
  const url = config.url ?? appUrl();
  const uae = url === UAE_ORIGIN;
  const logoUrl = `${url}/email-logo-light.png`;
  const preheader = content.preheader ?? content.paragraphs[0] ?? content.heading;
  const hasLines = Boolean(content.lines && content.lines.length > 0);
  const priced = Boolean(content.lines?.some((line) => line.amount));

  const label = (text: string, color = MUTED) =>
    `<div style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:${color};font-weight:700">${escapeHtml(text)}</div>`;

  const logo = `<img src="${escapeHtml(logoUrl)}" width="176" alt="${escapeHtml(config.tradingName)}" style="display:block;border:0;outline:none;height:auto;width:176px;max-width:176px;color:#ffffff;font-size:22px;font-weight:700">`;

  const body = content.paragraphs
    .map((p) => `<p style="font-size:15px;line-height:1.7;color:${INK};margin:14px 0 0">${escapeHtml(p)}</p>`)
    .join("");

  const items = hasLines
    ? `<tr><td class="px" style="padding:30px 36px 0">
    ${label(content.linesTitle ?? "What you asked us for")}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-top:2px solid ${NAVY};border-collapse:collapse">
      ${content
        .lines!.map(
          (line) => `<tr>
        <td style="padding:13px 0;border-bottom:1px solid ${RULE}">
          <div style="font-size:14px;font-weight:600;color:${NAVY};line-height:1.4">${escapeHtml(line.name)}</div>
          ${line.sku ? `<div style="font-size:11px;color:${MUTED};font-family:Consolas,Menlo,monospace;margin-top:3px">${escapeHtml(line.sku)}</div>` : ""}
        </td>
        <td align="right" valign="top" style="padding:13px 0;border-bottom:1px solid ${RULE};white-space:nowrap">
          ${line.quantity ? `<span style="font-size:11px;color:${MUTED};letter-spacing:.06em;text-transform:uppercase">Qty</span>&nbsp;<span style="font-family:${SERIF};font-size:18px;font-weight:700;color:${NAVY}">${line.quantity}</span>` : ""}
        </td>${priced ? `
        <td align="right" valign="top" style="padding:13px 0 13px 18px;border-bottom:1px solid ${RULE};white-space:nowrap;font-size:14px;font-weight:600;color:${NAVY}">${line.amount ? escapeHtml(line.amount) : ""}</td>` : ""}
      </tr>`,
        )
        .join("")}
      ${(content.totals ?? [])
        .map(
          (t) => `<tr>
        <td colspan="${priced ? 2 : 1}" align="right" style="padding:${t.strong ? "14px" : "9px"} 0 ${t.strong ? "6px" : "0"};font-size:${t.strong ? "14px" : "13px"};color:${t.strong ? NAVY : MUTED};font-weight:${t.strong ? "700" : "400"}">${escapeHtml(t.label)}</td>
        <td align="right" style="padding:${t.strong ? "14px" : "9px"} 0 ${t.strong ? "6px" : "0"} 18px;white-space:nowrap;font-size:${t.strong ? "19px" : "13px"};font-family:${t.strong ? SERIF : SANS};color:${NAVY};font-weight:${t.strong ? "700" : "600"}">${escapeHtml(t.value)}</td>
      </tr>`,
        )
        .join("")}
    </table>
  </td></tr>`
    : "";

  const steps =
    content.steps && content.steps.length > 0
      ? `<tr><td class="px" style="padding:30px 36px 0">
    ${label("What happens next")}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px">
      ${content.steps
        .map(
          (step, index) => `<tr>
        <td valign="top" width="30" style="padding:0 0 12px">
          <div style="width:22px;height:22px;border-radius:11px;background:${NAVY};color:#ffffff;font-size:11px;font-weight:700;text-align:center;line-height:22px">${index + 1}</div>
        </td>
        <td valign="top" style="padding:2px 0 12px 8px;font-size:14px;color:${INK};line-height:1.6">${escapeHtml(step)}</td>
      </tr>`,
        )
        .join("")}
    </table>
  </td></tr>`
      : "";

  const detailBlock =
    details.length > 0
      ? `<tr><td class="px" style="padding:30px 36px 0">
    ${content.detailsTitle ? `${label(content.detailsTitle)}<div style="height:12px;line-height:12px;font-size:0">&nbsp;</div>` : ""}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid ${NAVY};border-collapse:collapse">
      ${details
        .map(
          ([k, v]) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid ${RULE};font-size:12px;color:${MUTED};width:38%">${escapeHtml(k)}</td>
        <td align="right" style="padding:9px 0;border-bottom:1px solid ${RULE};font-size:13px;color:${NAVY};font-weight:600">${escapeHtml(v)}</td>
      </tr>`,
        )
        .join("")}
    </table>
  </td></tr>`
      : "";

  const action = content.action
    ? `<tr><td class="px" style="padding:26px 36px 0">
    <a href="${escapeHtml(content.action.url)}" style="display:inline-block;background:${ACCENT};color:#ffffff;text-decoration:none;padding:13px 24px;border-radius:3px;font-size:14px;font-weight:700;letter-spacing:.02em">${escapeHtml(content.action.label)} &rarr;</a>
  </td></tr>`
    : "";

  const credentials =
    content.credentials && content.credentials.length > 0
      ? `<tr><td class="px" style="padding:6px 36px 0">
    <div style="background:${PANEL};border-radius:3px;padding:14px 16px">
      ${label("Certified and accredited")}
      <div style="font-size:12px;color:${NAVY};line-height:1.9;margin-top:6px;font-weight:600">${content.credentials.map((c) => escapeHtml(c)).join(` &nbsp;<span style="color:${ACCENT}">&bull;</span>&nbsp; `)}</div>
    </div>
  </td></tr>`
      : "";

  const whatWeDo = [0, 2]
    .map(
      (start) => `<tr>${(uae ? WHAT_WE_DO_UAE : WHAT_WE_DO).slice(start, start + 2)
        .map(
          ([title, text], j) => `<td class="stack" valign="top" width="50%" style="padding:0 ${j === 0 ? "14px" : "0"} 18px 0">
        <div style="border-top:2px solid ${ACCENT};padding-top:10px">
          <div style="font-size:13px;font-weight:700;color:${NAVY}">${escapeHtml(title)}</div>
          <div style="font-size:12px;color:${MUTED};line-height:1.6;margin-top:4px">${escapeHtml(text)}</div>
        </div>
      </td>`,
        )
        .join("")}</tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
<title>${escapeHtml(content.heading)}</title>
<style>
  @media only screen and (max-width:620px){
    .px{padding-left:22px !important;padding-right:22px !important}
    .stack{display:block !important;width:100% !important;box-sizing:border-box}
    .h1{font-size:25px !important}
  }
</style></head>
<body style="margin:0;padding:0;background:#e9edf3;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#e9edf3">${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9edf3;padding:28px 10px">
<tr><td align="center">
<table role="presentation" width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#ffffff;border-collapse:separate;border-radius:4px;overflow:hidden;font-family:${SANS};box-shadow:0 1px 3px rgba(11,33,71,.12)">

  <tr><td style="height:5px;line-height:5px;font-size:0;background:${ACCENT}">&nbsp;</td></tr>

  <tr><td class="px" style="padding:24px 36px;background:${NAVY}" bgcolor="${NAVY}">
    ${logo}
  </td></tr>

  <tr><td class="px" style="padding:30px 36px ${content.reference ? "34px" : "6px"}">
    ${content.eyebrow ? label(content.eyebrow, ACCENT) : ""}
    <div class="h1" style="font-family:${SERIF};font-size:30px;line-height:1.22;color:${NAVY};font-weight:700;margin-top:${content.eyebrow ? "16px" : "0"}">${escapeHtml(content.heading)}</div>
    ${content.greetingName ? `<p style="font-size:15px;line-height:1.7;color:${INK};margin:18px 0 0">Hello ${escapeHtml(greetingFirstName(content.greetingName))},</p>` : ""}
    ${body}
  </td></tr>

  ${
    content.reference
      ? `<tr><td class="px" style="padding:18px 36px;background:${NAVY}" bgcolor="${NAVY}">
    <div style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#8fa3c7;font-weight:700">Reference</div>
    <div style="font-family:Consolas,Menlo,monospace;font-size:15px;color:#ffffff;font-weight:700;margin-top:6px;letter-spacing:.02em">${escapeHtml(content.reference)}</div>
  </td></tr>`
      : ""
  }

  ${items}
  ${steps}
  ${detailBlock}
  ${action}

  ${
    content.footnote
      ? `<tr><td class="px" style="padding:26px 36px 0"><div style="font-size:12px;color:${MUTED};line-height:1.7;border-top:1px solid ${RULE};padding-top:14px">${escapeHtml(content.footnote)}</div></td></tr>`
      : ""
  }

  <tr><td class="px" style="padding:30px 36px 0">
    <div style="font-size:14px;color:${INK};line-height:1.7">Kind regards,</div>
    <div style="font-family:${SERIF};font-size:18px;font-weight:700;color:${NAVY};margin-top:6px">The ${escapeHtml(config.tradingName)} team</div>
    <div style="font-size:12px;color:${MUTED};line-height:1.7;margin-top:4px">${escapeHtml(config.entityName)}${contact ? `<br><a href="mailto:${escapeHtml(contact)}" style="color:${NAVY};text-decoration:none">${escapeHtml(contact)}</a>` : ""}<br><a href="${escapeHtml(url)}" style="color:${NAVY};text-decoration:none">${escapeHtml(url.replace(/^https?:\/\//, ""))}</a></div>
  </td></tr>

  <tr><td class="px" style="padding:34px 36px 0"><div style="border-top:1px solid ${RULE}"></div></td></tr>

  <tr><td class="px" style="padding:28px 36px 0">
    ${label("Who we are", ACCENT)}
    <div style="font-family:${SERIF};font-size:20px;line-height:1.35;color:${NAVY};font-weight:700;margin-top:10px">${escapeHtml(config.tagline)}</div>
    <p style="font-size:14px;color:${INK};line-height:1.75;margin:12px 0 0">${escapeHtml(config.tradingName)} ${uae ? ABOUT_UAE : "is an enterprise technology partner. We supply software licensing, IT hardware, and cloud and IT solutions from the publishers and manufacturers your organisation already relies on, consolidated into a single procurement relationship: one team, one point of contact, and written quotations you can take straight to your finance department."}</p>
  </td></tr>

  <tr><td class="px" style="padding:22px 36px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${whatWeDo}</table>
  </td></tr>

  ${credentials}

  <tr><td class="px" style="padding:26px 36px 30px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${RULE};border-radius:4px;border-collapse:separate">
      <tr><td style="padding:18px 20px">
        <div style="font-family:${SERIF};font-size:17px;font-weight:700;color:${NAVY}">Something to add?</div>
        <div style="font-size:13px;color:${INK};line-height:1.7;margin-top:4px">Reply to this email and it goes straight to our team.${content.reference ? ` Please keep <strong>${escapeHtml(content.reference)}</strong> in the subject.` : ""}</div>
        ${contact ? `<div style="margin-top:10px;font-size:13px"><a href="mailto:${escapeHtml(contact)}" style="color:${NAVY};text-decoration:none;font-weight:600">${escapeHtml(contact)}</a></div>` : ""}
      </td></tr>
    </table>
  </td></tr>

  <tr><td class="px" style="padding:24px 36px 26px;background:${NAVY}" bgcolor="${NAVY}">
    <div style="font-size:11px;color:#a9b9d6;line-height:1.75">
      This message was sent by ${escapeHtml(config.tradingName)} about activity involving your email address at ${escapeHtml(url.replace(/^https?:\/\//, ""))}.
    </div>
    <div style="font-size:11px;color:#a9b9d6;line-height:1.75;margin-top:12px;border-top:1px solid #243a63;padding-top:12px">
      <strong style="color:#ffffff">${escapeHtml(config.entityName)}</strong>${config.formattedAddress ? `<br>${escapeHtml(config.formattedAddress)}` : ""}<br>
      <a href="${escapeHtml(url)}" style="color:#ffffff">${escapeHtml(url.replace(/^https?:\/\//, ""))}</a>
    </div>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}
