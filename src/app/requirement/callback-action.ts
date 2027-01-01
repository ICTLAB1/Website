"use server";

import { z } from "zod";

import { attributionFromForm } from "@/lib/attribution";
import { clientIp } from "@/lib/auth/request";
import { hit, LIMITS } from "@/lib/auth/rate-limit";
import { recordAudit } from "@/lib/audit";
import { formatIndianPhone } from "@/lib/phone-format";
import { crmSite } from "@/lib/region-server";
import { createRequirement } from "@/lib/requirement-service";
import { requirementSchema, type RequirementState } from "@/lib/rfq";
import { fieldErrorsOf } from "@/lib/validation";

/**
 * The quick enquiry: a name, a mobile number and the product, and nothing else.
 *
 * It is an ordinary enquiry. It goes through `createRequirement`, so it gets the same reference, shows
 * in the same enquiry list, is told to the CRM as a new lead and is mailed to sales like every other
 * one. The differences are only what it does not ask for: no email address and no company, which is
 * why the email is stored empty (so no acknowledgement is sent) and the company reads "Not given".
 * The note sales reads says it is a call-back request and how the visitor asked to be answered.
 *
 * The Indian site only: the UAE site's enquiries carry a country and a different sales number.
 */

const CHANNELS = { callback: "Call me back", whatsapp: "Reply on WhatsApp" } as const;

const quickSchema = z.object({
  contactName: z.string().trim().min(2, "Enter your name.").max(120),
  contactPhone: z
    .string()
    .trim()
    .max(32)
    .regex(/^[+()\-.\s0-9]+$/, "Enter a mobile number, for example 97114 92098.")
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, "Enter a mobile number with at least 10 digits."),
  product: z.string().trim().min(2, "Tell us which product.").max(200),
});

export async function submitQuickEnquiry(_previous: RequirementState, formData: FormData): Promise<RequirementState> {
  const ip = await clientIp();

  // A field a person never sees; a script filling in every input does. Same wording as any refusal.
  if (String(formData.get("website") ?? "").trim().length > 0) {
    return { status: "error", message: "We could not send that. Please call or WhatsApp us instead." };
  }

  const limit = hit(`quick-enquiry:${ip ?? "anonymous"}`, LIMITS.enquiry.limit, LIMITS.enquiry.windowSeconds);
  if (!limit.allowed) {
    return { status: "error", message: "You have sent several requests recently. Please call or WhatsApp us if this is urgent." };
  }

  if (await crmSite()) {
    return { status: "error", message: "We could not send that. Please use the enquiry form on this page instead." };
  }

  const parsed = quickSchema.safeParse({
    contactName: formData.get("contactName"),
    contactPhone: formatIndianPhone(String(formData.get("contactPhone") ?? "").trim()),
    product: formData.get("product"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error) };
  }

  const channelKey = String(formData.get("channel") ?? "") === "whatsapp" ? "whatsapp" : "callback";
  // A path only. Whatever the browser sent, a query string or another host is dropped.
  const rawPage = String(formData.get("sourcePage") ?? "").split(/[?#]/)[0] ?? "";
  const page = /^\/[A-Za-z0-9/_.-]{0,200}$/.test(rawPage) ? rawPage : "";

  const requirement = requirementSchema.safeParse({
    lines: [{ description: parsed.data.product, quantity: 1, brands: [], omitQuantity: true, needsReview: false }],
    context: [
      "Quick enquiry: name, mobile and product only. Quantity and company not asked.",
      `Asked to be answered by: ${CHANNELS[channelKey]}`,
      page ? `Sent from page: ${page}` : null,
    ]
      .filter((line): line is string => line !== null)
      .join("\n"),
    attribution: attributionFromForm(formData),
  });
  if (!requirement.success) {
    return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: fieldErrorsOf(requirement.error) };
  }

  const result = await createRequirement(
    requirement.data,
    { contactName: parsed.data.contactName, contactEmail: "", contactPhone: parsed.data.contactPhone, companyName: "Not given" },
    { userId: null, companyId: null },
  );
  if (!result.ok) return { status: "error", message: result.message };

  await recordAudit({
    actorId: null,
    action: "requirement.created",
    entityType: "Enquiry",
    entityId: result.reference,
    metadata: { lines: 1, form: "quick" },
    ip,
  });

  return {
    status: "success",
    reference: result.reference,
    message: `Your reference is ${result.reference}.`,
  };
}
