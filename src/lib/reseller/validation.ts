import { z } from "zod";

import { isValidGstin, normaliseGstin } from "@/lib/gstin";
import { MAX_SEATS_PER_LINE } from "@/lib/reseller/pricing";

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).optional().or(z.literal(""));

/** A hostname such as contoso.onmicrosoft.com or contoso.in. Lower-cased. */
const DOMAIN = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date.").optional().or(z.literal(""));
const optInt = (max: number) => z.coerce.number().int().min(0).max(max).optional().or(z.literal("").transform(() => undefined));
const emailOpt = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200).optional().or(z.literal(""));

/** The onboarding form. Saved as a draft as it is filled in; the gaps function decides what submitting needs. */
export const onboardingDraftSchema = z.object({
  country: z.string().trim().min(2).max(5),
  entityType: optional(80),
  tradeName: optional(160),
  registrationNumber: optional(60),
  incorporatedOn: isoDate,
  website: optional(200).refine((v) => !v || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), "Enter the full address, starting with https://"),
  yearsInBusiness: optInt(100),
  employeeCount: optInt(1_000_000),
  annualTurnoverBand: optional(60),
  taxId: optional(40),
  pan: optional(10),

  contactName: text(120).min(2, "Enter the name of the person applying."),
  contactEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  contactPhone: optional(40),
  financeContactName: optional(120),
  financeContactEmail: emailOpt,
  technicalContactName: optional(120),
  technicalContactEmail: emailOpt,
  signatoryName: optional(120),
  signatoryTitle: optional(120),

  businessNote: optional(1500),
  customerSegments: optional(500),
  regionsServed: optional(300),
  otherBrands: optional(300),
  currentMicrosoftSeats: optInt(10_000_000),
  expectedMonthlySeats: optInt(1_000_000),
  mpnId: optional(20).refine((v) => !v || /^\d{5,10}$/.test(v), "A Microsoft Partner Network ID is digits only."),
  hearAboutUs: optional(60),

  requestedCredit: z.coerce.number().min(0).max(1_000_000_000).optional().or(z.literal("").transform(() => undefined)),
  requestedPaymentTerms: optional(40),

  ref1Name: optional(120), ref1Company: optional(160), ref1Email: emailOpt, ref1Phone: optional(40),
  ref2Name: optional(120), ref2Company: optional(160), ref2Email: emailOpt, ref2Phone: optional(40),
});

/**
 * Identity rules that depend on the country. India's GSTIN and PAN have a
 * checkable shape and are checked; elsewhere a tax number has no shape this
 * site can know, so it is only required to be plausible.
 */
export function identityErrors(country: string, taxId?: string, pan?: string): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  if (country === "IN") {
    if (taxId && !isValidGstin(normaliseGstin(taxId))) errors.taxId = ["Enter a valid 15-character GSTIN."];
    if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(pan)) errors.pan = ["Enter a valid 10-character PAN."];
  } else if (taxId && !/^[A-Za-z0-9][A-Za-z0-9 .\-/]{3,38}$/.test(taxId)) {
    errors.taxId = ["Enter the number as it appears on your registration certificate."];
  }
  return errors;
}

export type OnboardingFacts = {
  country: string;
  taxId?: string | null;
  pan?: string | null;
  entityType?: string | null;
  registrationNumber?: string | null;
  yearsInBusiness?: number | null;
  businessNote?: string | null;
  signatoryName?: string | null;
  signatoryTitle?: string | null;
  financeContactEmail?: string | null;
  referenceCount: number;
  kinds: string[];
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  postcode?: string | null;
};

/** What is still missing before an application can be submitted, in plain words. */
export function onboardingGaps(f: OnboardingFacts, requiredKinds: Array<{ kind: string; label: string }>): string[] {
  const gaps: string[] = [];
  if (f.country === "IN") {
    if (!f.taxId) gaps.push("GSTIN");
    if (!f.pan) gaps.push("PAN");
  }
  if (!f.entityType) gaps.push("type of business entity");
  if (!f.registrationNumber) gaps.push("company registration number");
  if (!f.addressLine1 || !f.city || !f.postcode || (f.country === "IN" && !f.state)) gaps.push("registered address");
  if (f.yearsInBusiness == null) gaps.push("years in business");
  if (!f.businessNote) gaps.push("a note about your business");
  if (!f.signatoryName || !f.signatoryTitle) gaps.push("authorised signatory");
  if (!f.financeContactEmail) gaps.push("finance contact email (invoices go here)");
  if (f.referenceCount < 1) gaps.push("at least one trade reference");
  for (const need of requiredKinds) if (!f.kinds.includes(need.kind)) gaps.push(`${need.label} upload`);
  return gaps;
}

/** Address as typed. Every part is optional so a draft can be saved part-way; submitting checks what is missing. */
export const addressSchema = z.object({
  addressLine1: optional(160),
  addressLine2: optional(160),
  city: optional(80),
  state: optional(80),
  postcode: optional(12),
  billingAddress: optional(400),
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
  compliance: z.literal("on", { message: "Please confirm the sanctions and anti-bribery declaration." }),
  dataConsent: z.literal("on", { message: "Please agree to how we handle your data." }),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  companyName: optional(160),
  tierId: z.string().optional().or(z.literal("")),
  creditLimitRupees: z.coerce.number().min(0).max(1_000_000_000).optional().or(z.literal("").transform(() => undefined)),
  billingCurrency: z.enum(["INR", "USD", "AED"]).default("INR"),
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
  country: z.string().trim().min(2).max(5).default("IN"),
  /** A GSTIN for an Indian customer, any tax number elsewhere. India's is checked in the action. */
  gstin: optional(40),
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
  billingCurrency: z.enum(["INR", "USD", "AED"]).optional(),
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

/* ───────────────────────── onboarding steps ───────────────────────── */

export const STEPS = [
  { key: "country", label: "Country" },
  { key: "business", label: "Business" },
  { key: "addresses", label: "Addresses" },
  { key: "people", label: "People and email" },
  { key: "ownership", label: "Ownership" },
  { key: "profile", label: "Trade profile" },
  { key: "credit", label: "References and credit" },
  { key: "documents", label: "Documents" },
  { key: "review", label: "Review and submit" },
] as const;
export type StepKey = (typeof STEPS)[number]["key"];
export const isStepKey = (v: unknown): v is StepKey => STEPS.some((s) => s.key === v);

/** The fields each step saves. A step never touches another step's fields. */
const KEYS: Record<string, string[]> = {
  business: ["entityType", "tradeName", "registrationNumber", "incorporatedOn", "taxId", "pan", "yearsInBusiness", "employeeCount", "annualTurnoverBand", "website"],
  people: ["contactName", "contactEmail", "contactPhone", "financeContactName", "financeContactEmail", "technicalContactName", "technicalContactEmail", "signatoryName", "signatoryTitle"],
  profile: ["businessNote", "customerSegments", "regionsServed", "otherBrands", "mpnId", "currentMicrosoftSeats", "expectedMonthlySeats", "hearAboutUs"],
  credit: ["requestedCredit", "requestedPaymentTerms", "ref1Name", "ref1Company", "ref1Email", "ref1Phone", "ref2Name", "ref2Company", "ref2Email", "ref2Phone"],
};

export function stepSchema(step: string) {
  const keys = KEYS[step];
  if (!keys) return null;
  const pick = Object.fromEntries(keys.map((k) => [k, true])) as Record<string, true>;
  // The full schema requires contact name and email; a step that does not carry them must not demand them.
  return onboardingDraftSchema.partial().pick(pick as never);
}

export const ownershipSchema = z.object({
  noOwnerOver25: z.string().optional(),
  pepDeclared: z.enum(["yes", "no"], { message: "Answer the question about politically exposed persons." }),
  pepDetails: optional(600),
});

export const DECLARATIONS = [
  { key: "accurate", label: "I confirm the information and documents are true and complete, and that I am authorised to apply for this company." },
  { key: "terms", label: "I accept TechZoid's reseller terms, and understand that approval, pricing and credit are decided by TechZoid and may be changed or withdrawn." },
  { key: "sanctions", label: "Neither my company, its owners and directors, nor its customers are subject to sanctions, and we will not resell to sanctioned parties or countries." },
  { key: "antibribery", label: "My company complies with applicable anti-bribery, anti-corruption and anti-money-laundering law." },
  { key: "exportControl", label: "My company will comply with applicable export-control law and will not supply software for prohibited end uses." },
  { key: "dataProtection", label: "I agree that TechZoid may process this information, verify it with registries, screening providers and the references given, and transfer it between the countries where TechZoid operates, for the purposes of assessing and administering this application." },
] as const;
export const DECLARATIONS_VERSION = "2026-11";
