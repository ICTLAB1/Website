"use server";

import { z } from "zod";

import { attributionFromForm } from "@/lib/attribution";
import { clientIp } from "@/lib/auth/request";
import { hit, LIMITS } from "@/lib/auth/rate-limit";
import { chatIsOpen } from "@/lib/chat-hours";
import { recordAudit } from "@/lib/audit";
import { formatIndianPhone } from "@/lib/phone-format";
import { crmSite } from "@/lib/region-server";
import { createRequirement } from "@/lib/requirement-service";
import { requirementSchema, type RequirementState } from "@/lib/rfq";
import { fieldErrorsOf } from "@/lib/validation";

/**
 * The site chat: a name, a mobile number and a question. Each question becomes an ordinary enquiry, so it gets a
 * reference, shows in the enquiry list, is told to the CRM as a new lead and is mailed to sales, the same as the quick
 * enquiry. Staff answer it by phone or WhatsApp; no paid chat service is involved. The Indian site only.
 */

const chatSchema = z.object({
  contactName: z.string().trim().min(2, "Enter your name.").max(120),
  contactPhone: z
    .string()
    .trim()
    .max(32)
    .regex(/^[+()\-.\s0-9]+$/, "Enter a mobile number, for example 98765 43210.")
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, "Enter a mobile number with at least 10 digits."),
  question: z.string().trim().min(5, "Type your question.").max(1000),
});

export async function submitChatQuestion(_previous: RequirementState, formData: FormData): Promise<RequirementState> {
  const ip = await clientIp();

  // A field a person never sees; a script filling in every input does. Same wording as any refusal.
  if (String(formData.get("website") ?? "").trim().length > 0) {
    return { status: "error", message: "We could not send that. Please call or WhatsApp us instead." };
  }

  const limit = hit(`chat-question:${ip ?? "anonymous"}`, LIMITS.enquiry.limit, LIMITS.enquiry.windowSeconds);
  if (!limit.allowed) {
    return { status: "error", message: "You have sent several requests recently. Please call or WhatsApp us if this is urgent." };
  }

  if (await crmSite()) {
    return { status: "error", message: "We could not send that. Please use the enquiry form on this page instead." };
  }

  const parsed = chatSchema.safeParse({
    contactName: formData.get("contactName"),
    contactPhone: formatIndianPhone(String(formData.get("contactPhone") ?? "").trim()),
    question: formData.get("question"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error) };
  }

  // A path only. Whatever the browser sent, a query string or another host is dropped.
  const rawPage = String(formData.get("sourcePage") ?? "").split(/[?#]/)[0] ?? "";
  const page = /^\/[A-Za-z0-9/_.-]{0,200}$/.test(rawPage) ? rawPage : "";

  const requirement = requirementSchema.safeParse({
    lines: [{ description: "Question from the site chat", quantity: 1, brands: [], omitQuantity: true, needsReview: false }],
    context: [
      "Site chat question. Name and mobile only; no email, quantity or company asked.",
      `Asked ${chatIsOpen() ? "during" : "outside"} chat hours (10am to 7pm IST, Monday to Saturday).`,
      `Question: ${parsed.data.question}`,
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
    metadata: { lines: 1, form: "chat" },
    ip,
  });

  return {
    status: "success",
    reference: result.reference,
    message: `Your reference is ${result.reference}.`,
  };
}
