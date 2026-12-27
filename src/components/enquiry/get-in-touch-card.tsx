"use client";

import { useActionState } from "react";
import { UaeCountryField } from "@/components/enquiry/uae-site";
import { useFormStatus } from "react-dom";

import { submitRequirement } from "@/app/requirement/actions";
import { AttributionFields } from "@/components/analytics/attribution-fields";
import { useRequirementConversion } from "@/components/enquiry/use-requirement-conversion";
import { Field, FormError, FormStateProvider, Honeypot, Input } from "@/components/ui/form";
import type { RequirementState } from "@/lib/rfq";
import { FormPrivacyNotice } from "@/components/ui/form-privacy-notice";

/**
 * A short "Get in touch" card for the right of a page opening: five fields and
 * one button, the way a shop's service page asks.
 *
 * It posts to the same action as every other enquiry form, so a submission is an
 * ordinary lead — same reference, same CRM record, same acknowledgement email,
 * same conversion event, then the thank-you page. `subject` names what the page
 * is about and becomes the lead's one line, so sales sees "Email migration" and
 * not an empty request. Honeypot and the shared rate limit apply.
 */
function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 w-full rounded-(--radius-md) bg-shop-blue-700 text-[16.5px] font-semibold text-white hover:bg-shop-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shop-blue-700 disabled:opacity-70"
    >
      {pending ? "Sending…" : "Submit"}
    </button>
  );
}

export function GetInTouchCard({
  subject,
  source,
  phone,
  email,
  quantityLabel = "No. of users",
}: {
  /** What the last field counts: people for software and services, units for hardware. */
  quantityLabel?: string;
  subject: string;
  source: string;
  phone?: string | null;
  email?: string | null;
}) {
  const [state, formAction] = useActionState<RequirementState, FormData>(submitRequirement, { status: "idle" });
  useRequirementConversion(state, source);

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-(--radius-lg) bg-white p-6 text-center shadow-lg">
        <p className="text-[1.15rem] font-semibold text-graphite-900">Thank you — we have your details</p>
        <p className="mt-2 text-[16px] text-ink-600">Taking you to the confirmation…</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="rounded-(--radius-lg) bg-white p-6 shadow-lg" aria-label="Get in touch">
      <h2 className="text-center text-[1.3rem] font-semibold text-graphite-900">Get in touch</h2>
      <input type="hidden" name="form" value="quick" />
      <input type="hidden" name="lines.0.description" value={subject} />
      <AttributionFields />
      <Honeypot />
      {state.status === "error" && state.message ? <div className="mt-3"><FormError>{state.message}</FormError></div> : null}
      <FormStateProvider fieldErrors={state.fieldErrors ?? {}}>
        <div className="mt-4 space-y-3">
          <Field label="Name" name="contactName" required>
            <Input required maxLength={120} autoComplete="name" />
          </Field>
          <Field label="Business email" name="contactEmail" required>
            <Input type="email" required autoComplete="email" inputMode="email" />
          </Field>
          <Field label="Phone number" name="contactPhone" required>
            <Input type="tel" required autoComplete="tel" inputMode="tel" />
          </Field>
          <Field label="Company name" name="companyName" required>
            <Input required maxLength={160} autoComplete="organization" />
          </Field>
          <UaeCountryField />
          <Field label={quantityLabel} name="lines.0.quantity" required>
            <Input type="number" required min={1} max={100000} inputMode="numeric" autoComplete="off" />
          </Field>
        </div>
      </FormStateProvider>
      <div className="mt-4">
        <Submit />
      </div>
      <FormPrivacyNotice purpose="get back to you about this request" className="mt-3 text-center" />
      {phone || email ? (
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[15px] text-shop-blue-700">
          {phone ? <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-medium hover:underline">{phone}</a> : null}
          {email ? <a href={`mailto:${email}`} className="font-medium hover:underline">{email}</a> : null}
        </p>
      ) : null}
    </form>
  );
}
