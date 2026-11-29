import { z } from "zod";

import { isValidGstin, normaliseGstin } from "@/lib/gstin";
import { MAX_SEATS_PER_LINE } from "@/lib/reseller/pricing";

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).optional().or(z.literal(""));

/** A hostname such as contoso.onmicrosoft.com or contoso.in. Lower-cased. */
const DOMAIN = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** The onboarding form. Saved as a draft with only the basics; everything below is required to submit. */
export const onboardingDraftSchema = z.object({
  contactName: text(120).min(2, "Enter the name of the person applying."),
  contactEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  contactPhone: optional(40),
  tradeName: optional(160),
  website: optional(200).refine((v) => !v || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), "Enter the full address, starting with https://"),
  mpnId: optional(20).refine((v) => !v || /^\d{5,10}$/.test(v), "A Microsoft Partner Network ID is digits only."),
  yearsInBusiness: z.coerce.number().int().min(0).max(100).optional().or(z.literal("").transform(() => undefined)),
  expectedMonthlySeats: z.coerce.number().int().min(0).max(1_000_000).optional().or(z.literal("").transform(() => undefined)),
  businessNote: optional(1500),
  gstin: optional(15).refine((value) => !value || isValidGstin(normaliseGstin(value)), "Enter a valid 15-character GSTIN."),
  pan: optional(10).refine((value) => !value || /^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(value), "Enter a valid 10-character PAN."),
});

/** What must be present before an application can be submitted. Returns the missing items, in plain words. */
export function onboardingGaps(input: { gstin?: string | null; pan?: string | null; yearsInBusiness?: number | null; businessNote?: string | null; kinds: string[]; addressLine1?: string | null; city?: string | null; state?: string | null; postcode?: string | null }): string[] {
  const gaps: string[] = [];
  if (!input.gstin) gaps.push("GSTIN");
  if (!input.pan) gaps.push("PAN");
  if (!input.addressLine1 || !input.city || !input.state || !input.postcode) gaps.push("registered address");
  if (input.yearsInBusiness == null) gaps.push("years in business");
  if (!input.businessNote) gaps.push("a short note about your business");
  if (!input.kinds.includes("GST_CERTIFICATE")) gaps.push("GST certificate upload");
  if (!input.kinds.includes("PAN")) gaps.push("PAN card upload");
  return gaps;
}

export const addressSchema = z.object({
  addressLine1: text(160).min(2, "Enter the registered address."),
  city: text(80).min(2, "Enter the city."),
  state: text(80).min(2, "Enter the state."),
  postcode: text(10).min(4, "Enter the PIN code."),
});

export const applicationSchema = z.object({
  contactName: text(120).min(2, "Enter the name of the person applying."),
  contactEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  contactPhone: optional(40),
  businessNote: optional(1500),
  declaration: z.literal("on", { message: "Please confirm the declaration to apply." }),
});

export const submitSchema = z.object({
  declaration: z.literal("on", { message: "Please accept the reseller terms to submit." }),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  companyName: optional(160),
  tierId: z.string().optional().or(z.literal("")),
  creditLimitRupees: z.coerce.number().min(0).max(1_000_000_000).optional().or(z.literal("").transform(() => undefined)),
  note: optional(600),
});

export const invoiceSchema = z.object({
  reference: z.string().min(1),
  number: text(40).min(1, "Enter the invoice number."),
  invoiceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the invoice date."),
  amountRupees: z.coerce.number().positive("Enter the invoice total including GST.").max(1_000_000_000),
  note: optional(300),
});

export const messageSchema = z.object({ reference: z.string().min(1), body: text(2000).min(2, "Write a message.") });

export const customerSchema = z.object({
  name: text(160).min(2, "Enter the customer's name."),
  tenantDomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(DOMAIN, "Enter the customer's domain, for example contoso.onmicrosoft.com or contoso.in."),
  gstin: optional(15).refine((value) => !value || isValidGstin(normaliseGstin(value)), "Enter a valid 15-character GSTIN, or leave it blank."),
  contactName: optional(120),
  contactEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200).optional().or(z.literal("")),
  notes: optional(1000),
});

export const agreementSchema = z.object({
  customerId: z.string().min(1),
  attestedBy: text(120).min(2, "Enter the name of the person at the customer who accepted."),
  confirm: z.literal("on", { message: "Please confirm the customer has accepted the Microsoft customer agreement." }),
});

export const orderLineSchema = z.object({
  variantId: z.string().min(1),
  seats: z.coerce.number().int().min(1, "Seats must be at least 1.").max(MAX_SEATS_PER_LINE, "That is more seats than one line can carry."),
});

export const placeOrderSchema = z.object({
  customerId: z.string().min(1, "Choose a customer."),
  lines: z.array(orderLineSchema).min(1, "Add at least one product.").max(40, "An order can carry up to 40 lines."),
  note: optional(1000),
});

export const decisionSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT", "SUSPEND", "REINSTATE", "REQUEST_INFO"]),
  tierId: z.string().optional().or(z.literal("")),
  /** In rupees as typed; converted to paise by the action. */
  creditLimitRupees: z.coerce.number().min(0).max(1_000_000_000).optional(),
  decisionNote: optional(1000),
  kycNotes: optional(2000),
});

export const ledgerSchema = z.object({
  kind: z.enum(["PAYMENT", "ADJUSTMENT"]),
  amountRupees: z.coerce.number().refine((n) => n !== 0, "Enter an amount.").refine((n) => Math.abs(n) <= 1_000_000_000, "That amount is too large."),
  reference: optional(80),
  note: text(500).min(3, "A note is required for every ledger entry."),
});

export const tierSchema = z.object({
  name: text(60).min(2, "Name the tier."),
  discountPercent: z.coerce.number().min(0).max(100),
});
