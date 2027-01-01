import "server-only";
import { sendMail } from "@/lib/mail";
import { formatMoney } from "@/lib/money";
import type { BankingDetails } from "@/lib/banking-config";
import { emailCredentials, renderEmailHtml, renderEmailText, type EmailContent } from "@/lib/emails/shell";
import { getSiteConfig } from "@/lib/site-config";
import { googleReviewHref } from "@/lib/office-map";

/**
 * The three messages a buyer gets about an order, on the one shared layout.
 *
 * These were bare paragraphs with no header, no company details and no
 * structure — a receipt that looked like a note from nobody. Now they carry the
 * same header, accreditations, "who we are" and footer as the enquiry
 * acknowledgement and every other notice, an itemised table where there is a
 * price, and the reference in its own bar.
 *
 * Fire-and-forget, as everything in `transactional.ts` is: the order exists
 * whether or not the email does. Wording is the original wording of the
 * messages these replace, only laid out; no time, price or promise is added.
 */

async function deliver(to: string, subject: string, content: EmailContent) {
  const config = await getSiteConfig();
  const full: EmailContent = { ...content, credentials: await emailCredentials() };
  void sendMail({
    to,
    subject,
    text: renderEmailText(full, config),
    html: renderEmailHtml(full, config),
    purpose: "transactional",
  });
}

/** An order from outside India has been recorded and the buyer is being sent to pay by card. */
export async function sendOverseasOrderEmail(input: {
  to: string;
  name: string;
  reference: string;
  item: { name: string; sku: string; quantity: number };
  currency: string;
  totals: { subtotalMinor: number; feeMinor: number; totalMinor: number };
  feeLabel: string;
  feePercent: number;
}): Promise<void> {
  const money = (minor: number) => formatMoney(minor, input.currency);
  await deliver(input.to, `Your order ${input.reference}`, {
    eyebrow: "Order received",
    heading: "Thank you. We have your order.",
    greetingName: input.name,
    preheader: `Your order ${input.reference} is recorded. Total ${money(input.totals.totalMinor)}. You are being taken to our card payment page.`,
    reference: input.reference,
    paragraphs: [
      "Thank you for your order. It is recorded against the reference below.",
      "You are being taken to our card payment page. If it did not complete, reply to this email and we will help you pay.",
    ],
    linesTitle: "Your order",
    lines: [{ name: input.item.name, sku: input.item.sku, quantity: input.item.quantity, amount: money(input.totals.subtotalMinor) }],
    totals: [
      { label: "Goods", value: money(input.totals.subtotalMinor) },
      { label: `${input.feeLabel} (${input.feePercent}%)`, value: money(input.totals.feeMinor) },
      { label: "Total to pay", value: money(input.totals.totalMinor), strong: true },
    ],
  });
}

/** A rupee order has been placed; says what happens next and, when configured, how to pay by transfer. */
export async function sendOrderReceivedEmail(input: {
  to: string;
  name: string;
  reference: string;
  totalMinor: number;
  banking: BankingDetails | null;
  cardPaymentPending: boolean;
}): Promise<void> {
  const total = formatMoney(input.totalMinor);
  const paragraphs = [
    "Thank you. Your order has reached us and is recorded against the reference below.",
    "Our team is confirming availability and will be in touch with provisioning details and a GST invoice.",
    ...(input.cardPaymentPending ? ["If you have just paid by card, please disregard the transfer details below."] : []),
  ];
  const b = input.banking;
  await deliver(input.to, `We have received your order (${input.reference})`, {
    eyebrow: "Order received",
    heading: "Thank you. We have your order.",
    greetingName: input.name,
    preheader: `We have your order ${input.reference}. Order total including GST ${total}.`,
    reference: input.reference,
    paragraphs,
    details: [["Order total including GST", total]],
    ...(b
      ? {
          detailsTitle: "Pay against the GST invoice by bank transfer",
          details: [
            ["Order total including GST", total],
            ["Account name", b.accountName],
            ["Bank", `${b.bankName}, ${b.branch}`],
            ["Account number", b.accountNumber],
            ["IFSC", b.ifsc],
            ["Account type", b.accountType],
            ["UPI", b.upiId],
          ] as EmailContent["details"],
          footnote: "Please reference your order number with the payment.",
        }
      : {}),
  });
}

/** The money arrived. Overseas orders carry no GST, so no GST invoice is mentioned for them. */
export async function sendPaymentReceivedEmail(input: {
  to: string;
  name: string;
  reference: string;
  amountMinor: number;
  currency: string;
}): Promise<void> {
  const amount = formatMoney(input.amountMinor, input.currency);
  const overseas = input.currency !== "INR";
  await deliver(input.to, `Payment received for order ${input.reference}`, {
    eyebrow: "Payment received",
    heading: "Payment received. Your order is confirmed.",
    greetingName: input.name,
    preheader: `We have received your payment of ${amount} for order ${input.reference}.`,
    reference: input.reference,
    paragraphs: [
      `We have received your payment of ${amount} for order ${input.reference}.`,
      overseas
        ? "Your order is confirmed. We are provisioning it now and will send the licence details and your invoice shortly."
        : "Your order is confirmed. We are provisioning it now and will send the licence details and your GST invoice shortly.",
    ],
    details: [["Amount received", amount]],
    // Once the order is confirmed, an invitation to say how it went, on our Google listing. Rupee orders only.
    ...(overseas ? {} : { action: { label: "Review us on Google", url: googleReviewHref() } }),
  });
}
