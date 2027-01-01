"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  IndiaOnly,
  UaeCountryField,
  useIsUaeSite,
} from "@/components/enquiry/uae-site";
import { useActionState, useEffect, useId, useState } from "react";
import { useFormStatus } from "react-dom";

import { submitRequirement } from "@/app/requirement/actions";
import { AttributionFields } from "@/components/analytics/attribution-fields";
import { GstinField } from "@/components/enquiry/gstin-field";
import { useRequirementConversion } from "@/components/enquiry/use-requirement-conversion";
import { Button } from "@/components/ui/button";
import {
  Field,
  FormError,
  FormStateProvider,
  Honeypot,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form";
import type { RequirementState } from "@/lib/rfq";
import { FormPrivacyNotice } from "@/components/ui/form-privacy-notice";

/**
 * The bulk quote form: a product, how many seats, for how long, and who to reply to.
 *
 * One component used in two places — at the foot of every product page (where
 * it replaces the shorter form, with the product already filled in) and on
 * `/get-a-quote/bulk` for 50 seats and up. It posts to the same action as every
 * other enquiry form, so a submission is an ordinary lead: same reference, same
 * CRM push, same acknowledgement email, same conversion event. The product is
 * searched from the site's own catalogue through the existing suggest endpoint
 * and is still free text, because "Microsoft 365 plus Teams Phone for 120" is a
 * thing a buyer types.
 *
 * Nothing from the form is put in the address or in an analytics event: the
 * conversion carries the reference and the form's name, like the others.
 */

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      progress={pending}
      className="w-full sm:w-auto"
    >
      {pending ? "Sending…" : "Get my bulk quote"}
    </Button>
  );
}

export function BulkQuoteForm({
  product = "",
  source = "bulk_quote",
  minSeats = 1,
  defaultSeats,
  id = "quote",
}: {
  /** Prefilled on a product page. */
  product?: string;
  /** Reported with the conversion, so a report can tell the forms apart. */
  source?: string;
  minSeats?: number;
  defaultSeats?: number;
  id?: string;
}) {
  const onUae = useIsUaeSite();
  const pathname = usePathname();
  const listId = useId();
  const [state, formAction] = useActionState<RequirementState, FormData>(
    submitRequirement,
    { status: "idle" },
  );
  useRequirementConversion(state, source);

  // Controlled: React clears an uncontrolled form after every action, refusals included.
  const [values, setValues] = useState<Record<string, string>>({
    "lines.0.description": product,
    "lines.0.quantity": defaultSeats ? String(defaultSeats) : "",
    term: "1yr",
  });
  const bind = (name: string) => ({
    name,
    value: values[name] ?? "",
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  // Product search from the site's own data; products only, and never a refusal shown.
  const [options, setOptions] = useState<string[]>([]);
  const query = (values["lines.0.description"] ?? "").trim();
  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/search/suggest?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (!response.ok) return;
        const payload = (await response.json()) as {
          data?: { results?: { title: string; href: string }[] };
        };
        const titles = (payload.data?.results ?? [])
          .filter((result) => result.href.startsWith("/products/"))
          .map((result) => result.title);
        setOptions([...new Set(titles)].slice(0, 8));
      } catch {
        // Offline or aborted: the field is still a text box.
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  if (state.status === "success") {
    // The conversion hook is already sending the visitor to /thank-you.
    return (
      <p role="status" className="text-body text-ink-700">
        Thank you — we have your request. Taking you to the confirmation…
      </p>
    );
  }

  return (
    <form id={id} action={formAction} className="space-y-5">
      <input type="hidden" name="form" value="bulk" />
      <input type="hidden" name="sourcePage" value={pathname ?? ""} readOnly />
      <AttributionFields />
      <Honeypot />

      {state.status === "error" && state.message ? (
        <FormError>{state.message}</FormError>
      ) : null}

      <datalist id={listId}>
        {options.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>

      <FormStateProvider fieldErrors={state.fieldErrors ?? {}}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Product"
            name="lines.0.description"
            required
            hint="Start typing to search our catalogue."
          >
            <Input
              {...bind("lines.0.description")}
              required
              maxLength={200}
              list={listId}
              autoComplete="off"
            />
          </Field>
          <Field label="Number of seats" name="lines.0.quantity" required>
            <Input
              {...bind("lines.0.quantity")}
              type="number"
              required
              min={minSeats}
              max={100000}
              inputMode="numeric"
              autoComplete="off"
            />
          </Field>
          <Field label="Licence term" name="term">
            <Select {...bind("term")}>
              <option value="monthly">Monthly</option>
              <option value="1yr">1 year</option>
              <option value="3yr">3 years</option>
            </Select>
          </Field>
          <Field label="Company name" name="companyName">
            <Input
              {...bind("companyName")}
              maxLength={160}
              autoComplete="organization"
            />
          </Field>
          <IndiaOnly>
            <GstinField
              hint="For the GST invoice. We can fill in the company details from it."
              defaultValue={values.gstin ?? ""}
              onChange={(next) => setValues((current) => ({ ...current, gstin: next }))}
            />
          </IndiaOnly>
          <UaeCountryField />
          <Field label="Your name" name="contactName" required>
            <Input
              {...bind("contactName")}
              required
              maxLength={120}
              autoComplete="name"
            />
          </Field>
          <Field label="Work email" name="contactEmail" required>
            <Input
              {...bind("contactEmail")}
              type="email"
              required
              autoComplete="email"
              inputMode="email"
            />
          </Field>
          <Field
            label="Phone number"
            name="contactPhone"
            required
            hint={
              onUae
                ? "With or without +971, e.g. 50 123 4567."
                : "With or without +91, e.g. 98765 43210."
            }
          >
            <Input
              {...bind("contactPhone")}
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
            />
          </Field>
        </div>
        <Field label="Anything else we should know?" name="message">
          <Textarea {...bind("message")} rows={3} maxLength={1500} />
        </Field>
      </FormStateProvider>

      <div className="border-t border-line pt-5">
        <Submit />
        <p className="mt-3 text-label text-ink-500">
          Our licensing team replies within one working day. Sending this places
          no order and commits you to nothing.
        </p>
        <IndiaOnly>
          <p className="mt-2 text-label text-ink-500">
            Not sure a licence is genuine?{" "}
            <Link href="/genuine-licences" className="underline">
              See how to check it yourself
            </Link>
            .
          </p>
        </IndiaOnly>
        <FormPrivacyNotice />
      </div>
    </form>
  );
}
