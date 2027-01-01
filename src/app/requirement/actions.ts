"use server";

import { z } from "zod";

import { attributionFromForm } from "@/lib/attribution";
import { formatIndianPhone } from "@/lib/phone-format";
import { getSessionUser } from "@/lib/auth/session";
import { canTransact } from "@/lib/auth/guards";
import { canInCompany } from "@/lib/auth/capabilities";
import { clientIp } from "@/lib/auth/request";
import { hit, LIMITS } from "@/lib/auth/rate-limit";
import { recordAudit } from "@/lib/audit";
import { crmSite } from "@/lib/region-server";
import { UAE_ENQUIRY_COUNTRIES } from "@/lib/region";
import { createRequirement } from "@/lib/requirement-service";
import { globalLeadSchema, globalLines, hasCountryCode, readGlobalLead, type GlobalLead } from "@/lib/global-lead";
import {
  REQUIREMENT_LINE_SLOTS,
  requirementSchema,
  type RequirementLine,
  type RequirementState,
} from "@/lib/rfq";
import { emailSchema, fieldErrorsOf, phoneSchema } from "@/lib/validation";

/**
 * Submitting a requirement.
 *
 * The form is deliberately forgiving: three line slots, of which one must be
 * filled, and every specification optional. A procurement officer who knows
 * they need "twenty laptops for the architects" and nothing else about them
 * still has a requirement worth quoting, and a form that refuses it until they
 * pick a processor is a form that loses the order to a phone call.
 *
 * Open to visitors who are not signed in, like the enquiry basket and the
 * contact form: making somebody register before they can ask a question is how
 * a supplier finds out about a tender after it closed.
 */

/** Stored where the visitor gave no company. */
const NO_COMPANY = "Not given";

const contactSchema = z.object({
  contactName: z.string().trim().min(2, "Enter your name.").max(120),
  contactEmail: emailSchema,
  contactPhone: phoneSchema,
  // Optional: a buyer asking what something costs should not have to name a company first. The column
  // cannot be empty, so a blank is stored as "Not given". The international form still asks for one (below).
  companyName: z
    .string()
    .trim()
    .max(160)
    .refine((value) => value === "" || value.length >= 2, "Enter your organisation, or leave it empty.")
    .transform((value) => (value === "" ? NO_COMPANY : value)),
  gstin: z.string().trim().max(15).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
});

/** Reads one line slot, or null when the slot was left empty. */
function readLine(formData: FormData, index: number): unknown | null {
  const description = String(formData.get(`lines.${index}.description`) ?? "").trim();
  if (description.length === 0) return null;

  const quantityRaw = String(formData.get(`lines.${index}.quantity`) ?? "").trim();
  const quantity = Number.parseInt(quantityRaw, 10);

  const optional = (name: string) => {
    const value = String(formData.get(`lines.${index}.${name}`) ?? "").trim();
    return value.length > 0 ? value : undefined;
  };

  const brands = String(formData.get(`lines.${index}.brands`) ?? "")
    .split(",")
    .map((brand) => brand.trim())
    .filter((brand) => brand.length > 0)
    .slice(0, 8);

  return {
    description,
    // A blank or unreadable quantity becomes 1 rather than an error: somebody
    // asking about "a server" has told us the quantity, in words.
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    brands,
    processor: optional("processor"),
    memory: optional("memory"),
    storage: optional("storage"),
    display: optional("display"),
    graphics: optional("graphics"),
    operatingSystem: optional("operatingSystem"),
    note: optional("note"),
    needsReview: false,
  } satisfies Partial<RequirementLine> & { description: string; quantity: number };
}

/** The bulk-quote form's terms and the page it was sent from, as the lines sales reads. */
const BULK_TERMS: Record<string, string> = {
  monthly: "Monthly",
  "1yr": "1 year",
  "3yr": "3 years",
};

function bulkContext(formData: FormData, gstin: string | undefined): string {
  const term = BULK_TERMS[String(formData.get("term") ?? "")] ?? "Not stated";
  // A path only. Whatever the browser sent, a query string or another host is dropped.
  const rawPage = String(formData.get("sourcePage") ?? "").split(/[?#]/)[0] ?? "";
  const page = /^\/[A-Za-z0-9/_.-]{0,200}$/.test(rawPage) ? rawPage : "";
  const message = String(formData.get("message") ?? "").trim().slice(0, 1500);
  return [
    "Bulk quote request (50+ seats)",
    `Licence term: ${term}`,
    gstin ? `GSTIN: ${gstin}` : null,
    page ? `Sent from page: ${page}` : null,
    message ? `\nMessage:\n${message}` : null,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export async function submitRequirement(
  _previous: RequirementState,
  formData: FormData,
): Promise<RequirementState> {
  const user = await getSessionUser();
  const ip = await clientIp();

  /*
   * A honeypot: a field a person never sees (hidden off-screen, not focusable)
   * and a script filling in every input does. Answered with the same refusal
   * wording as any other failure and recorded nowhere — no enquiry, no CRM
   * lead, no conversion — so a bot learns nothing it can adapt to.
   */
  if (String(formData.get("website") ?? "").trim().length > 0) {
    return { status: "error", message: "We could not send that. Please call or WhatsApp us instead." };
  }

  const limit = hit(
    `requirement:${user?.id ?? ip ?? "anonymous"}`,
    LIMITS.enquiry.limit,
    LIMITS.enquiry.windowSeconds,
  );
  if (!limit.allowed) {
    return {
      status: "error",
      message: "You have sent several requirements recently. Please contact us directly if this is urgent.",
    };
  }

  /*
   * The same two gates the enquiry API applies, for the same reasons: an
   * unconfirmed address is a typo waiting to receive somebody else's quotation,
   * and a read-only colleague may not commit their organisation to anything.
   */
  if (user && !(await canTransact(user))) {
    return {
      status: "error",
      message:
        "Please confirm your email address before sending a requirement. We have sent you a link; you can request another from your account.",
    };
  }
  if (user && !canInCompany(user, "enquiries.act")) {
    return {
      status: "error",
      message: "Your access is read-only. Ask a colleague with procurement access to send this.",
    };
  }

  const contact = contactSchema.safeParse({
    contactName: formData.get("contactName"),
    contactEmail: formData.get("contactEmail"),
    // Indian numbers are accepted with or without +91 and with any spacing, and
    // stored the one way (`+91 9711492098`); anything else is left as typed.
    contactPhone: formatIndianPhone(String(formData.get("contactPhone") ?? "").trim()),
    companyName: String(formData.get("companyName") ?? ""),
    gstin: String(formData.get("gstin") ?? "").toUpperCase(),
    // Absent, not blank, on the compact form — which has no city field — and
    // `null` is not a string as far as the schema is concerned.
    city: String(formData.get("city") ?? ""),
  });
  if (!contact.success) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(contact.error),
    };
  }

  /*
   * The landing-page form, which asks for two things the others are forgiving
   * about: a job title, and an actual quantity. Everywhere else a blank
   * quantity becomes 1 ("a server" has told us the number, in words); here the
   * field is labelled "Estimated quantity or number of licences" and is
   * required, so a blank is a visitor who skipped it, not one who meant "one".
   *
   * Whether this is that form is read from the submission, which a client
   * controls. That only decides how strict the checks are; nothing here is
   * more permissive when it is absent, because the strict checks are a subset
   * of the ones every form gets.
   */
  const formKind = formData.get("form");

  /*
   * The international landing page's form (`/global`). It asks different
   * questions — country, who is asking, which publishers, a band of users,
   * a currency — so it is read and checked here, before the generic checks
   * that expect a product line and a number.
   */
  let global: GlobalLead | null = null;
  if (formKind === "global") {
    const parsed = globalLeadSchema.safeParse(readGlobalLead(formData));
    const errors: Record<string, string[]> = parsed.success ? {} : fieldErrorsOf(parsed.error);
    if (contact.data.companyName === NO_COMPANY) errors.companyName = ["Enter your organisation."];
    if (!hasCountryCode(contact.data.contactPhone)) {
      errors.contactPhone = ["Include your country code, for example +971 50 123 4567."];
    }
    if (!parsed.success || Object.keys(errors).length > 0) {
      return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: errors };
    }
    global = parsed.data;
  }

  // The landing form and the compact one both ask for a real number of users.
  const bulk = formKind === "bulk";
  const landing = formKind === "landing" || formKind === "quick" || bulk;
  const designation = String(formData.get("contactDesignation") ?? "").trim();
  const landingErrors: Record<string, string[]> = {};
  // The seven-field landing form still asks for a company (its own list of what sales needs); the quote
  // forms that carry a GSTIN do not.
  if (formKind === "landing" && contact.data.companyName === NO_COMPANY) {
    landingErrors.companyName = ["Enter your organisation."];
  }
  if (landing) {
    // Optional: only a value that is there has to make sense.
    if (designation.length > 120) landingErrors.contactDesignation = ["Keep your designation under 120 characters."];
    const quantity = Number.parseInt(String(formData.get("lines.0.quantity") ?? "").trim(), 10);
    if (!Number.isFinite(quantity) || quantity < 1) {
      landingErrors["lines.0.quantity"] = ["Enter how many — a number of 1 or more."];
    }
  }
  if (Object.keys(landingErrors).length > 0) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: landingErrors,
    };
  }

  /*
   * The UAE site asks which country the enquiry is from, and requires it. The country rides on the enquiry's
   * own country column (the Indian site's default is India), so sales sees it without opening anything.
   */
  const uaeSite = await crmSite();
  const uaeCountry = String(formData.get("uaeCountry") ?? "").trim();
  if (uaeSite && !global && !(UAE_ENQUIRY_COUNTRIES as readonly string[]).includes(uaeCountry)) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: { uaeCountry: ["Choose your country."] },
    };
  }

  const lines = global
    ? globalLines(global)
    : Array.from({ length: REQUIREMENT_LINE_SLOTS }, (_, index) => readLine(formData, index)).filter(
        (line) => line !== null,
      );

  if (lines.length === 0) {
    return {
      status: "error",
      message: "Tell us what you need — at least one line.",
      fieldErrors: { "lines.0.description": ["Say what you need."] },
    };
  }

  const requirement = requirementSchema.safeParse({
    lines,
    deliveryLocation: String(formData.get("deliveryLocation") ?? "").trim() || undefined,
    requiredBy: String(formData.get("requiredBy") ?? "").trim() || undefined,
    budgetNote: String(formData.get("budgetNote") ?? "").trim() || undefined,
    context: global
      ? global.message
        ? `Message:\n${global.message}`
        : undefined
      : bulk
        ? bulkContext(formData, contact.data.gstin)
        : String(formData.get("context") ?? "").trim() || undefined,
    international: global
      ? { country: global.country, customerType: global.customerType, currency: global.currency, users: global.users }
      : undefined,
    contactDesignation: designation || undefined,
    attribution: attributionFromForm(formData),
  });
  if (!requirement.success) {
    return {
      status: "error",
      message: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(requirement.error),
    };
  }

  const result = await createRequirement(requirement.data, global ? { ...contact.data, country: global.country } : uaeSite ? { ...contact.data, country: uaeCountry } : contact.data, {
    // Never from the form: the organisation comes from the session or not at all.
    userId: user?.id ?? null,
    companyId: user?.companyId ?? null,
  });

  if (!result.ok) return { status: "error", message: result.message };

  await recordAudit({
    actorId: user?.id ?? null,
    action: "requirement.created",
    entityType: "Enquiry",
    entityId: result.reference,
    metadata: { lines: requirement.data.lines.length },
    ip,
  });

  return {
    status: "success",
    reference: result.reference,
    message: `Thank you — your reference is ${result.reference}. We have emailed a copy to ${contact.data.contactEmail}.`,
  };
}
