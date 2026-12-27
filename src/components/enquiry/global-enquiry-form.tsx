"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import { submitRequirement } from "@/app/requirement/actions";
import { AttributionFields } from "@/components/analytics/attribution-fields";
import { useRequirementConversion } from "@/components/enquiry/use-requirement-conversion";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormError, FormStateProvider, Honeypot, Input, Select, Textarea } from "@/components/ui/form";
import {
  GLOBAL_COUNTRY_GROUPS,
  GLOBAL_CURRENCIES,
  GLOBAL_CUSTOMER_TYPES,
  GLOBAL_CUSTOMER_TYPE_EVENT,
  GLOBAL_OTHER_COUNTRY,
  GLOBAL_PRODUCTS,
  GLOBAL_USER_BANDS,
  RESELLER_TYPE,
} from "@/lib/global-lead";
import type { RequirementState } from "@/lib/rfq";
import { FormPrivacyNotice } from "@/components/ui/form-privacy-notice";

/**
 * The quote form on the international landing page.
 *
 * It posts to the same server action as every other requirement form, so a lead
 * from here is an ordinary enquiry: the same reference, the same email to sales
 * (with the lead source block, now with country, customer type and currency
 * under it), the same acknowledgement, and the same conversion — the Google Ads
 * "quote form submit" tag and GA4's `generate_lead` — through
 * `useRequirementConversion`.
 *
 * The one difference from the others is where the visitor goes next. They stay
 * on this page and are thanked here: `/thank-you` carries a shelf of products
 * priced in rupees, which is the wrong thing to show somebody who arrived from
 * an advert in another country.
 */

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? "Sending…" : "Get a quote"}
    </Button>
  );
}

export function GlobalEnquiryForm() {
  const [state, formAction] = useActionState<RequirementState, FormData>(submitRequirement, { status: "idle" });
  useRequirementConversion(state, "global_landing", false);

  const [values, setValues] = useState<Record<string, string>>({ currency: "USD" });
  const [products, setProducts] = useState<string[]>([]);
  const [productError, setProductError] = useState<string | null>(null);
  const thanksRef = useRef<HTMLDivElement>(null);

  /*
   * "Become a partner" sits further up the page and chooses the customer type
   * for the visitor. It can arrive as a custom event (the button), or from the
   * address (`?type=reseller`), so a link can be shared.
   */
  useEffect(() => {
    const choose = (type: string | null | undefined) => {
      if (type === RESELLER_TYPE) setValues((current) => ({ ...current, customerType: RESELLER_TYPE }));
    };
    if (new URLSearchParams(window.location.search).get("type") === "reseller") choose(RESELLER_TYPE);
    const onChoose = (event: Event) => choose((event as CustomEvent<string>).detail);
    window.addEventListener(GLOBAL_CUSTOMER_TYPE_EVENT, onChoose);
    return () => window.removeEventListener(GLOBAL_CUSTOMER_TYPE_EVENT, onChoose);
  }, []);

  useEffect(() => {
    if (state.status === "success") {
      // The form collapses to a short message; bring the message to the visitor rather than leaving them looking at the footer.
      thanksRef.current?.scrollIntoView({ block: "center" });
      thanksRef.current?.focus({ preventScroll: true });
    }
  }, [state.status]);

  const bind = (name: string) => ({
    name,
    value: values[name] ?? "",
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  if (state.status === "success" && state.reference) {
    return (
      <div ref={thanksRef} tabIndex={-1} role="status" className="py-2 outline-none">
        <h3 className="text-[1.25rem] font-semibold text-graphite-900">Thank you. We have your request.</h3>
        <p className="mt-3 text-body leading-relaxed text-graphite-900">
          Our licensing team will reply within one working day with a written quotation.
        </p>
        <p className="mt-3 text-body leading-relaxed text-ink-600">{state.message}</p>
        <p className="mt-4 text-meta leading-relaxed text-ink-600">Nothing is ordered and nothing is charged at this stage.</p>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-5"
      onSubmit={(event) => {
        // A group of checkboxes cannot be `required` as a group, so it is checked here; the server checks it too.
        if (products.length === 0) {
          event.preventDefault();
          setProductError("Choose at least one.");
          document.getElementById("global-products")?.scrollIntoView({ block: "center" });
        }
      }}
    >
      <input type="hidden" name="form" value="global" />
      <AttributionFields />
      <Honeypot />

      {state.status === "error" && state.message ? <FormError>{state.message}</FormError> : null}

      <FormStateProvider fieldErrors={state.fieldErrors ?? {}}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" name="contactName" required>
            <Input {...bind("contactName")} required maxLength={120} autoComplete="name" />
          </Field>
          <Field label="Work email" name="contactEmail" required>
            <Input {...bind("contactEmail")} type="email" required autoComplete="email" inputMode="email" />
          </Field>
          <Field label="Phone with country code" name="contactPhone" required hint="For example +971 50 123 4567.">
            <Input
              {...bind("contactPhone")}
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              placeholder="+971 50 123 4567"
            />
          </Field>
          <Field label="Company" name="companyName" required>
            <Input {...bind("companyName")} required maxLength={160} autoComplete="organization" />
          </Field>
          <Field label="Country" name="country" required>
            <Select {...bind("country")} required autoComplete="country-name">
              <option value="" disabled>
                Choose your country
              </option>
              {GLOBAL_COUNTRY_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.countries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={GLOBAL_OTHER_COUNTRY}>{GLOBAL_OTHER_COUNTRY}</option>
            </Select>
          </Field>
          <Field label="Number of users" name="users" required>
            <Select {...bind("users")} required>
              <option value="" disabled>
                Choose a range
              </option>
              {GLOBAL_USER_BANDS.map((band) => (
                <option key={band} value={band}>
                  {band}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <fieldset className="min-w-0">
          <legend className="text-[15px] font-medium text-ink-800">
            I am
            <span className="ml-0.5 text-danger-600" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            {GLOBAL_CUSTOMER_TYPES.map((type) => (
              <label key={type.value} className="inline-flex min-h-11 items-center gap-2 text-[15px] text-ink-700">
                <input
                  type="radio"
                  name="customerType"
                  value={type.value}
                  required
                  checked={values.customerType === type.value}
                  onChange={() => setValues((current) => ({ ...current, customerType: type.value }))}
                  className="h-4 w-4 accent-[var(--color-accent-700)]"
                />
                {type.label}
              </label>
            ))}
          </div>
          {state.fieldErrors?.customerType?.[0] ? (
            <p className="mt-1 text-[13.5px] font-medium text-danger-700">{state.fieldErrors.customerType[0]}</p>
          ) : null}
        </fieldset>

        <fieldset id="global-products" className="min-w-0">
          <legend className="text-[15px] font-medium text-ink-800">
            Products needed
            <span className="ml-0.5 text-danger-600" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-4">
            {GLOBAL_PRODUCTS.map((product) => (
              <Checkbox
                key={product}
                name="products"
                value={product}
                label={product}
                className="min-h-11 items-center"
                checked={products.includes(product)}
                onChange={(event) => {
                  setProductError(null);
                  setProducts((current) =>
                    event.target.checked ? [...current, product] : current.filter((entry) => entry !== product),
                  );
                }}
              />
            ))}
          </div>
          {productError || state.fieldErrors?.products?.[0] ? (
            <p className="mt-1 text-[13.5px] font-medium text-danger-700">
              {productError ?? state.fieldErrors?.products?.[0]}
            </p>
          ) : null}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preferred currency" name="currency">
            <Select {...bind("currency")}>
              {GLOBAL_CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Message" name="message">
          <Textarea {...bind("message")} rows={4} maxLength={1500} />
        </Field>
      </FormStateProvider>

      <div className="border-t border-line pt-5">
        <SubmitButton />
        <p className="mt-3 text-label text-ink-500">Sending this places no order and commits you to nothing.</p>
        <FormPrivacyNotice />
      </div>
    </form>
  );
}
