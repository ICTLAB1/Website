import { z } from "zod";
// Imported for its effect: it installs the message map, so no validator in
// this file can show a customer a sentence written by the library. See
// `lib/zod-messages.ts`.
import "@/lib/zod-messages";
import { attributionSchema } from "@/lib/attribution";
import { isValidGstin } from "@/lib/gstin";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/password-policy";

/**
 * Every request body is parsed through one of these schemas before it reaches
 * business logic. Unknown keys are stripped, so a client cannot smuggle extra
 * fields (role, price, status) into a create or update.
 */

/*
 * The maximum carries a message of its own.
 *
 * Every `.max()` in this file came through here with no message, so pasting an
 * over-long value into any field on the site produced "String must contain at
 * most 254 character(s)". The map in `zod-messages.ts` would now catch it, but
 * saying it here keeps the sentence beside the rule it describes, and the two
 * agree on wording.
 */
const trimmed = (max: number) =>
  z.string().trim().max(max, `Use ${max} characters or fewer.`);

export const emailSchema = trimmed(254)
  // Not a length rule: it is how this schema says the field is required, and
  // an empty box should be told so rather than given a character count.
  .min(3, "Enter your email address.")
  .email("Enter a valid email address.")
  .transform((value) => value.toLowerCase());

/** Loose on purpose: international numbers vary, we only reject obvious junk. */
export const PHONE_HELP = "Enter a phone number like 97114 92098 or +91 97114 92098.";
export const phoneSchema = trimmed(32)
  .min(6, PHONE_HELP)
  .regex(/^[+()\-.\s0-9]+$/, PHONE_HELP);

/**
 * Indian GSTIN: 2-digit state code, 10-char PAN, entity digit, Z, check digit.
 *
 * The shape *and* the check digit. The fifteenth character is computed from the
 * first fourteen, so a single mistyped or transposed character is detectable
 * here rather than by the customer's finance team after the invoice has gone
 * out — which is where it was being detected, because this used to check the
 * shape alone and "07AAICT5606J1Z5" has a perfectly good shape.
 *
 * The two messages are different on purpose. "Not fifteen characters" and
 * "fifteen characters, one of them wrong" call for different things from the
 * person typing: look at the length, or look at the characters.
 */
export const gstinSchema = trimmed(15)
  .regex(
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
    "Enter a valid 15-character GSTIN.",
  )
  .refine(
    isValidGstin,
    "That GSTIN fails its own check digit — please check it for a typo.",
  );

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH)
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/[0-9]/, "Include a number.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX_LENGTH),
  next: z.string().optional(),
});

export const registerSchema = z.object({
  name: trimmed(120).min(2, "Enter your full name."),
  email: emailSchema,
  password: passwordSchema,
  companyName: trimmed(160).min(2, "Enter your company name."),
  phone: phoneSchema.optional().or(z.literal("")),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: trimmed(200).min(20, "This reset link is not valid."),
  password: passwordSchema,
});

export const timelineSchema = z.enum([
  "IMMEDIATE",
  "WITHIN_30_DAYS",
  "WITHIN_90_DAYS",
  "EXPLORING",
]);

/** Quantity guard shared by every basket / enquiry path. */
export const quantitySchema = z
  .number({ error: "Quantity must be a number." })
  .int("Quantity must be a whole number.")
  .min(1, "Quantity must be at least 1.")
  .max(100_000, "For volumes above 100,000 seats, contact enterprise sales.");

export const enquiryItemSchema = z.object({
  sku: trimmed(64).min(1, "Choose a product."),
  quantity: quantitySchema,
  note: trimmed(500).optional(),
});

export const enquirySchema = z.object({
  contactName: trimmed(120).min(2, "Enter your full name."),
  companyName: trimmed(160).min(2, "Enter your company name."),
  contactEmail: emailSchema,
  contactPhone: phoneSchema,
  gstin: gstinSchema.optional().or(z.literal("")),
  country: trimmed(80).min(2, "Enter the country.").default("India"),
  city: trimmed(80).optional().or(z.literal("")),
  userCount: z.coerce.number().int().min(1).max(1_000_000).optional(),
  requirements: trimmed(4000).optional().or(z.literal("")),
  timeline: timelineSchema.default("EXPLORING"),
  items: z
    .array(enquiryItemSchema)
    .min(1, "Add at least one product to your enquiry.")
    .max(60, "An enquiry can contain at most 60 line items."),
  // Honeypot: a real visitor never fills this in.
  website: z.string().max(0).optional(),
  attribution: attributionSchema.optional(),
});

/**
 * What the contact form is about, in one place.
 *
 * Written down here because three screens had their own copy of it: this
 * schema, the admin queue's filter, and now the conversion the form reports.
 * A fifth topic added to one copy and not the others is a message that
 * validates and then cannot be filtered, or a lead that stops being counted.
 */
export const CONTACT_TOPICS = [
  "SALES",
  "ENTERPRISE",
  "SUPPORT",
  "GENERAL",
] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

/**
 * The two topics that are somebody asking to buy something.
 *
 * The other two are a support request and a question, and neither is a
 * conversion: counting them would teach a bidding strategy that a visitor with
 * a broken licence is the same outcome as a visitor asking for a quote, and it
 * would bid for more of both.
 */
export const LEAD_TOPICS: readonly ContactTopic[] = ["SALES", "ENTERPRISE"];

export function topicIsLead(topic: string): boolean {
  return (LEAD_TOPICS as readonly string[]).includes(topic);
}

export const contactSchema = z.object({
  name: trimmed(120).min(2, "Enter your full name."),
  email: emailSchema,
  phone: phoneSchema.optional().or(z.literal("")),
  companyName: trimmed(160).optional().or(z.literal("")),
  topic: z.enum(CONTACT_TOPICS).default("GENERAL"),
  message: trimmed(4000).min(
    10,
    "Tell us a little more (at least 10 characters).",
  ),
  website: z.string().max(0).optional(),
  attribution: attributionSchema.optional(),
});

/** First-round screening answers from /careers. Stored as a support ticket for HR; nothing here is a hiring decision. */
export const SCREENING_EXPERIENCE = ["Fresher", "Under 1 year", "1 to 3 years", "3 to 5 years", "5 to 10 years", "10+ years"] as const;
export const SCREENING_NOTICE = ["Immediately", "Up to 15 days", "30 days", "60 days", "90 days"] as const;

export const SCREENING_QUALIFICATION = ["12th pass", "Diploma", "Graduate", "Postgraduate", "Other"] as const;
export const SCREENING_YES_NO = ["Yes", "No"] as const;
export const SCREENING_SOURCE = ["Careers page", "LinkedIn", "Job portal", "Referral", "Search engine", "Other"] as const;

export const careerScreeningSchema = z.object({
  name: trimmed(120).min(2, "Enter your full name."),
  email: emailSchema,
  phone: phoneSchema,
  roleInterest: trimmed(160).min(2, "Tell us which role or area interests you."),
  experience: z.enum(SCREENING_EXPERIENCE, { message: "Choose your total experience." }),
  currentLocation: trimmed(120).min(2, "Enter your current city."),
  noticePeriod: z.enum(SCREENING_NOTICE, { message: "Choose your notice period." }),
  currentCtc: trimmed(80).optional().or(z.literal("")),
  expectedCtc: trimmed(80).optional().or(z.literal("")),
  qualification: z.enum(SCREENING_QUALIFICATION, { message: "Choose your highest qualification." }),
  currentEmployer: trimmed(160).optional().or(z.literal("")),
  officeBased: z.enum(SCREENING_YES_NO, { message: "Tell us if you can work from our New Delhi office." }),
  willingToRelocate: z.enum(SCREENING_YES_NO, { message: "Tell us if you can relocate." }),
  skills: trimmed(300).min(2, "List the tools or skills you use (for example Excel, Microsoft 365, CRM)."),
  languages: trimmed(160).min(2, "List the languages you can work in."),
  reasonForChange: trimmed(600).optional().or(z.literal("")),
  availableForInterview: trimmed(200).optional().or(z.literal("")),
  heardFrom: z.enum(SCREENING_SOURCE).optional().or(z.literal("")),
  relevantExperience: trimmed(1500).min(20, "Describe your relevant work in a few sentences (at least 20 characters)."),
  whyTechzoid: trimmed(1000).min(20, "Tell us why you want to join (at least 20 characters)."),
  profileUrl: trimmed(300).optional().or(z.literal("")),
  website: z.string().max(0).optional(),
});

export const profileSchema = z.object({
  name: trimmed(120).min(2, "Enter your full name."),
  phone: phoneSchema.optional().or(z.literal("")),
});

export const companySchema = z.object({
  name: trimmed(160).min(2, "Enter the company name."),
  gstin: gstinSchema.optional().or(z.literal("")),
  /*
   * Ten characters, five letters, four digits, one letter. Checked for shape
   * only: whether a PAN is real is a question for the income tax department,
   * and refusing a valid one because of a stricter rule than theirs would be
   * worse than accepting a typo.
   */
  pan: trimmed(10)
    .regex(
      /^[A-Z]{5}[0-9]{4}[A-Z]$/,
      "A PAN is ten characters, e.g. AAAPA1234A.",
    )
    .optional()
    .or(z.literal("")),
  phone: trimmed(24).optional().or(z.literal("")),
  website: trimmed(200).url("Enter a valid URL.").optional().or(z.literal("")),
  addressLine1: trimmed(200).optional().or(z.literal("")),
  addressLine2: trimmed(200).optional().or(z.literal("")),
  city: trimmed(80).optional().or(z.literal("")),
  state: trimmed(80).optional().or(z.literal("")),
  postcode: trimmed(20).optional().or(z.literal("")),
  country: trimmed(80).default("India"),
});

export const supportTicketSchema = z.object({
  subject: trimmed(160).min(4, "Enter a subject."),
  category: z.enum([
    "LICENSING",
    "BILLING",
    "TECHNICAL",
    "HARDWARE",
    "RENEWAL",
    "OTHER",
  ]),
  message: trimmed(4000).min(10, "Describe the issue in a little more detail."),
});

/** Flattens a Zod error into the shape the API contract expects. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string[]> {
  // Grouped as Zod 3's `flatten()` did: an issue on a field goes under that field's
  // first path segment, and an issue with no path is a form-level message.
  const output: Record<string, string[]> = {};
  const formErrors: string[] = [];
  for (const issue of error.issues) {
    if (issue.path.length > 0) {
      const key = String(issue.path[0]);
      (output[key] ??= []).push(issue.message);
    } else {
      formErrors.push(issue.message);
    }
  }
  if (formErrors.length > 0) output._form = formErrors;
  return output;
}

/**
 * Direct purchase ("buy now").
 *
 * Like the enquiry schema, this carries no price: the server re-reads the
 * catalogue from the SKU. A purchase order number is optional because not every
 * buyer raises one up front.
 */
export const directOrderSchema = z.object({
  sku: trimmed(64).min(1, "Choose a product."),
  quantity: quantitySchema,
  contactName: trimmed(120).min(2, "Enter your full name."),
  companyName: trimmed(160).min(2, "Enter your company name."),
  contactEmail: emailSchema,
  contactPhone: phoneSchema,
  gstin: gstinSchema.optional().or(z.literal("")),
  poNumber: trimmed(64).optional().or(z.literal("")),
  billingAddress: trimmed(400).optional().or(z.literal("")),
  /*
   * Which route the customer chose at checkout.
   *
   * A preference, not an instruction: the order is created identically either
   * way, and asking to pay by card when the gateway is off or unconfigured
   * simply produces the same order with no payment attached. Nothing about
   * what is owed depends on this field.
   */
  payWithCard: z.coerce.boolean().optional().default(false),
  /*
   * Which gateway, when `payWithCard` is true and more than one is available.
   * Ignored otherwise. Not trusted blindly at the route either — it is only
   * ever used to pick between gateways that `availablePaymentGateways` has
   * already said are configured.
   */
  gateway: z.enum(["stripe", "ccavenue"]).optional().default("stripe"),
  // Honeypot: a real visitor never fills this in.
  website: z.string().max(0).optional(),
});

/**
 * Buying from outside India, paid by card (`/api/orders/international`).
 *
 * Carries a SKU, a quantity and who is buying. The currency is the buyer's preference only; the price,
 * the fee and whether the route is available are decided on the server.
 */
export const internationalOrderSchema = z.object({
  sku: trimmed(64).min(1, "Choose a product."),
  quantity: quantitySchema,
  contactName: trimmed(120).min(2, "Enter your full name."),
  companyName: trimmed(160).min(2, "Enter your company name."),
  contactEmail: emailSchema,
  contactPhone: phoneSchema,
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Choose your country.")
    .refine((code) => code !== "IN", "Orders from India are placed by quotation or purchase order."),
  taxId: trimmed(64).optional().or(z.literal("")),
  billingAddress: trimmed(400).optional().or(z.literal("")),
  currency: z.enum(["USD", "AED"]).optional(),
  website: z.string().max(0).optional(),
});
