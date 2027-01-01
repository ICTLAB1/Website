"use client";

import { useActionState, useEffect, useState } from "react";
import { UaeCountryField, useIsUaeSite } from "@/components/enquiry/uae-site";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Field, FormError, FormStateProvider, Input, Select } from "@/components/ui/form";
import { submitRequirement } from "@/app/requirement/actions";
import type { RequirementState } from "@/lib/rfq";
import { AttributionFields } from "@/components/analytics/attribution-fields";
import { useRequirementConversion } from "@/components/enquiry/use-requirement-conversion";
import { matchProductOption, QUOTE_PRODUCT_EVENT } from "@/lib/quote-preselect";
import { QuoteThanks } from "@/components/enquiry/quote-thanks";
import { FormPrivacyNotice } from "@/components/ui/form-privacy-notice";

/**
 * The seven-field enquiry form that opens a landing page.
 *
 * Company name, contact person, designation, corporate email, phone, the
 * product they are interested in, and roughly how many. Nothing else: this is
 * the form a buyer arriving from an advert or a search result fills in without
 * thinking about it, and every extra field is a reason to leave.
 *
 * ## It is the requirement form, not a second pipeline
 *
 * It posts to the same server action as `/requirement`, so an enquiry from here
 * is an ordinary enquiry: the same reference, the same notification to sales,
 * the same acknowledgement to the customer, the same conversion event. The
 * "product" is the one line of the requirement and the "quantity" is that
 * line's quantity. A second table for landing-page leads would split the sales
 * team's attention across two inboxes, which the requirement service's own
 * comment names as the thing not to do.
 *
 * ## Which fields are required
 *
 * Name, phone, work email, product and how many — what sales needs to
 * reply sensibly. Company and designation are optional: company was a reason to leave, and
 * a blank is stored as "Not given". Designation was too: it was a reason to leave and sales
 * can ask on the call. The server checks the same things the browser does; the
 * `form` field below is what tells it this is the strict form.
 */

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} progress={pending} className="w-full sm:w-auto">
      {pending ? "Sending…" : label}
    </Button>
  );
}

export function LandingEnquiryForm({
  products,
  source,
  quantityLabel = "Estimated quantity or number of licences",
  quantityHint = "A rough number is fine.",
  submitLabel = "Request a quotation",
  phone = null,
}: {
  products: readonly string[];
  source: string;
  quantityLabel?: string;
  quantityHint?: string;
  submitLabel?: string;
  /** The sales number, for the thank-you line. */
  phone?: string | null;
}) {
  const onUae = useIsUaeSite();
  const [state, formAction] = useActionState<RequirementState, FormData>(submitRequirement, {
    status: "idle",
  });

  useRequirementConversion(state, source);

  /*
   * Controlled, because React clears an uncontrolled form after every action,
   * refusals included. A visitor told "enter your designation" would find the
   * other six fields emptied, and a form that does that loses the lead.
   */
  const [values, setValues] = useState<Record<string, string>>({});
  /*
   * The product, chosen for the visitor when they have said which one they mean:
   * from the address (`?product=`), or from a "Get my company quote" button on
   * the same page. Only ever one of this form's own options.
   */
  useEffect(() => {
    const choose = (wanted: string | null | undefined) => {
      const match = matchProductOption(products, wanted);
      if (match) setValues((current) => ({ ...current, "lines.0.description": match }));
    };
    choose(new URLSearchParams(window.location.search).get("product"));
    const onChoose = (event: Event) => choose((event as CustomEvent<string>).detail);
    window.addEventListener(QUOTE_PRODUCT_EVENT, onChoose);
    return () => window.removeEventListener(QUOTE_PRODUCT_EVENT, onChoose);
  }, [products]);

  const bind = (name: string) => ({
    name,
    value: values[name] ?? "",
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  if (state.status === "success" && state.reference) {
    return (
      <div role="status" className="py-2">
        <h3 className="text-[1.25rem] font-semibold text-graphite-900">Thank you — we have your enquiry</h3>
        <p className="mt-3 text-body leading-relaxed text-ink-600">{state.message}</p>
        <QuoteThanks phone={phone} />
        <p className="mt-4 text-meta leading-relaxed text-ink-600">
          Nothing is ordered and nothing is charged at this stage.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      {/* Tells the server this is the strict form: a quantity is required. */}
      <input type="hidden" name="form" value="landing" />
      <AttributionFields />

      {state.status === "error" && state.message ? <FormError>{state.message}</FormError> : null}

      <FormStateProvider fieldErrors={state.fieldErrors ?? {}}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name" name="companyName">
            <Input {...bind("companyName")} maxLength={160} autoComplete="organization" />
          </Field>
          <UaeCountryField />
          <Field label="Contact person's name" name="contactName" required>
            <Input {...bind("contactName")} required maxLength={120} autoComplete="name" />
          </Field>
          <Field label="Designation" name="contactDesignation">
            <Input {...bind("contactDesignation")} maxLength={120} autoComplete="organization-title" />
          </Field>
          <Field label="Corporate email" name="contactEmail" required>
            <Input {...bind("contactEmail")} type="email" required autoComplete="email" inputMode="email" />
          </Field>
          <Field label="Phone number" name="contactPhone" required hint={onUae ? "With or without +971, e.g. 50 123 4567." : "With or without +91, e.g. 98765 43210."}>
            <Input {...bind("contactPhone")} type="tel" required autoComplete="tel" inputMode="tel" />
          </Field>
          <Field label="Product interested in" name="lines.0.description" required>
            <Select {...bind("lines.0.description")} required>
              <option value="" disabled>
                Choose one
              </option>
              {products.map((product) => (
                <option key={product} value={product}>
                  {product}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={quantityLabel}
            name="lines.0.quantity"
            required
            hint={quantityHint}
          >
            <Input
              {...bind("lines.0.quantity")}
              type="number"
              required
              min={1}
              max={100000}
              inputMode="numeric"
              autoComplete="off"
            />
          </Field>
        </div>
      </FormStateProvider>

      <div className="border-t border-line pt-5">
        <SubmitButton label={submitLabel} />
        <p className="mt-3 text-label text-ink-500">
          Sending this places no order and commits you to nothing.
        </p>
        <FormPrivacyNotice />
      </div>
    </form>
  );
}
