"use client";

import { useActionState } from "react";
import {
  IndiaOnly,
  UaeCountryField,
  useIsUaeSite,
} from "@/components/enquiry/uae-site";
import { useFormStatus } from "react-dom";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Field,
  Fieldset,
  FormError,
  FormStateProvider,
  Input,
  Textarea,
} from "@/components/ui/form";
import { submitRequirement } from "@/app/requirement/actions";
import type { RequirementState } from "@/lib/rfq";
import { AttributionFields } from "@/components/analytics/attribution-fields";
import { useRequirementConversion } from "@/components/enquiry/use-requirement-conversion";
import { QuoteThanks } from "@/components/enquiry/quote-thanks";
import { FormPrivacyNotice } from "@/components/ui/form-privacy-notice";

/**
 * "Tell us what you need."
 *
 * Three line slots rather than an add-a-row control, and that is a deliberate
 * trade: repeatable rows need client-side array state, and this form is the one
 * a visitor reaches from an advert on a phone with a poor connection. Static
 * markup submits before hydration; a JavaScript-built list does not. Three
 * covers what people actually send — the laptops, the licensing that goes on
 * them, and one more thing — and anything longer belongs in the notes or in a
 * document.
 */

function SubmitButton({ label = "Send my requirement" }: { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} progress={pending}>
      {pending ? "Sending…" : label}
    </Button>
  );
}

function LineSlot({
  index,
  required,
  compact = false,
  defaultDescription,
}: {
  index: number;
  required: boolean;
  /** Description and quantity only. The specification fields are for hardware. */
  compact?: boolean;
  defaultDescription?: string;
}) {
  const name = (field: string) => `lines.${index}.${field}`;
  const onUae = useIsUaeSite();

  return (
    <Fieldset legend={index === 0 ? "What you need" : `Also needed (optional)`}>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field
          label="Description"
          name={name("description")}
          required={required}
          hint={
            index === 0
              ? onUae
                ? "In your own words — “Microsoft 365 for the sales team”, “Adobe Acrobat”."
                : "In your own words — “laptops for the design team”, “Adobe Acrobat”."
              : undefined
          }
        >
          <Input
            name={name("description")}
            required={required}
            maxLength={200}
            autoComplete="off"
            defaultValue={defaultDescription}
          />
        </Field>
        <Field
          label={compact ? "Users" : "Quantity"}
          name={name("quantity")}
          required={compact && index === 0}
        >
          <Input
            name={name("quantity")}
            required={compact && index === 0}
            type="number"
            min={1}
            max={100000}
            defaultValue={index === 0 ? 1 : undefined}
            inputMode="numeric"
          />
        </Field>
      </div>

      {compact ? null : (
        <>
          <Field
            label="Preferred brands"
            name={name("brands")}
            hint="Comma separated, if you have a preference. Leave blank and we will recommend."
          >
            <Input name={name("brands")} maxLength={200} autoComplete="off" />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Processor" name={name("processor")}>
              <Input
                name={name("processor")}
                maxLength={120}
                autoComplete="off"
              />
            </Field>
            <Field label="Memory" name={name("memory")}>
              <Input name={name("memory")} maxLength={60} autoComplete="off" />
            </Field>
            <Field label="Storage" name={name("storage")}>
              <Input name={name("storage")} maxLength={60} autoComplete="off" />
            </Field>
            <Field label="Display" name={name("display")}>
              <Input name={name("display")} maxLength={60} autoComplete="off" />
            </Field>
            <Field label="Graphics" name={name("graphics")}>
              <Input
                name={name("graphics")}
                maxLength={120}
                autoComplete="off"
              />
            </Field>
            <Field label="Operating system" name={name("operatingSystem")}>
              <Input
                name={name("operatingSystem")}
                maxLength={80}
                autoComplete="off"
              />
            </Field>
          </div>

          <Field label="Anything else about this line" name={name("note")}>
            <Textarea name={name("note")} rows={2} maxLength={600} />
          </Field>
        </>
      )}
    </Fieldset>
  );
}

export function RequirementForm({
  slots,
  defaults,
  compact = false,
  subject,
  source = "requirement",
  phone = null,
}: {
  slots: number;
  defaults: {
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    companyName?: string;
    gstin?: string;
  };
  /**
   * The short version, for a landing page.
   *
   * One line, a notes box and the four contact fields the action requires —
   * seven inputs instead of thirty-odd. It posts to the same action and
   * produces the same enquiry; everything it leaves out was optional already.
   * Somebody arriving from an advert for one product should not be shown
   * processor and memory fields before they can ask its price.
   */
  compact?: boolean;
  /** Prefills the first line, so the form on a product page names the product. */
  subject?: string;
  /** Which form this was, reported alongside the conversion. */
  source?: string;
  /** The sales number, for the thank-you line. */
  phone?: string | null;
}) {
  const [state, formAction] = useActionState<RequirementState, FormData>(
    submitRequirement,
    {
      status: "idle",
    },
  );

  useRequirementConversion(state, source);

  if (state.status === "success" && state.reference) {
    return (
      <div className="rounded-(--radius-lg) border border-line bg-white p-8">
        <h2 className="text-[1.25rem]">Requirement received</h2>
        <p className="mt-3 text-body leading-relaxed text-ink-600">
          {state.message}
        </p>
        {compact ? <QuoteThanks phone={phone} /> : null}
        <p className="mt-4 text-meta leading-relaxed text-ink-600">
          {compact
            ? ""
            : "We will come back to you with options and a written quotation. "}
          Nothing is ordered and nothing is charged at this stage.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/account/enquiries"
            className="inline-flex h-11 items-center rounded-(--radius-md) bg-graphite-900 px-5 text-meta font-medium text-white hover:bg-graphite-800"
          >
            Track it in your account
          </Link>
          <Link
            href="/products"
            className="inline-flex h-11 items-center rounded-(--radius-md) border border-line-strong px-5 text-meta font-medium text-graphite-900 hover:border-graphite-400"
          >
            Browse the catalogue
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className={compact ? "space-y-6" : "space-y-10"}>
      {/* The compact form asks for a number of users and says so to the server. */}
      {compact ? <input type="hidden" name="form" value="quick" /> : null}
      <AttributionFields />
      {state.status === "error" && state.message ? (
        <FormError>{state.message}</FormError>
      ) : null}

      <FormStateProvider fieldErrors={state.fieldErrors ?? {}}>
        <div className="space-y-8">
          {Array.from({ length: compact ? 1 : slots }, (_, index) => (
            <LineSlot
              key={index}
              index={index}
              required={index === 0}
              compact={compact}
              defaultDescription={index === 0 ? subject : undefined}
            />
          ))}
        </div>

        {compact ? (
          <Field
            label="Anything else we should know"
            name="context"
            hint="Optional — term, renewal date, existing licences, a tender to answer."
          >
            <Textarea name="context" rows={3} maxLength={2000} />
          </Field>
        ) : (
          <Fieldset legend="When and where">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Required by"
                name="requiredBy"
                hint="A date, or “end of Q3”."
              >
                <Input name="requiredBy" maxLength={80} autoComplete="off" />
              </Field>
              <Field label="Delivery location" name="deliveryLocation">
                <Input
                  name="deliveryLocation"
                  maxLength={200}
                  autoComplete="off"
                />
              </Field>
            </div>
            <Field
              label="Indicative budget"
              name="budgetNote"
              hint="Optional, and in whatever form you have it. It helps us recommend sensibly rather than guess."
            >
              <Input name="budgetNote" maxLength={120} autoComplete="off" />
            </Field>
            <Field
              label="Anything else we should know"
              name="context"
              hint="Standards to meet, a tender to answer, what you are replacing."
            >
              <Textarea name="context" rows={4} maxLength={2000} />
            </Field>
          </Fieldset>
        )}

        <Fieldset legend="Who to come back to">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name" name="contactName" required>
              <Input
                name="contactName"
                required
                maxLength={120}
                defaultValue={defaults.contactName}
                autoComplete="name"
              />
            </Field>
            <Field label="Work email" name="contactEmail" required>
              <Input
                name="contactEmail"
                type="email"
                required
                defaultValue={defaults.contactEmail}
                autoComplete="email"
              />
            </Field>
            <Field label="Phone" name="contactPhone" required>
              <Input
                name="contactPhone"
                type="tel"
                required
                defaultValue={defaults.contactPhone}
                autoComplete="tel"
              />
            </Field>
            <Field label="Organisation" name="companyName">
              <Input
                name="companyName"
                maxLength={160}
                defaultValue={defaults.companyName}
                autoComplete="organization"
              />
            </Field>
            {compact ? null : (
              <>
                <IndiaOnly>
                  <Field
                    label="GSTIN"
                    name="gstin"
                    hint="It goes on the quotation if you give one."
                  >
                    <Input
                      name="gstin"
                      maxLength={15}
                      className="uppercase"
                      defaultValue={defaults.gstin}
                      autoComplete="off"
                    />
                  </Field>
                </IndiaOnly>
                <UaeCountryField />
                <Field label="City" name="city">
                  <Input
                    name="city"
                    maxLength={80}
                    autoComplete="address-level2"
                  />
                </Field>
              </>
            )}
          </div>
        </Fieldset>
      </FormStateProvider>

      <div className="border-t border-line pt-6">
        <SubmitButton label={compact ? "Get my quotation" : undefined} />
        <IndiaOnly>
          <p className="mt-2 text-label text-ink-500">
            Not sure a licence is genuine?{" "}
            <Link href="/genuine-licences" className="underline">
              See how to check it yourself
            </Link>
            .
          </p>
        </IndiaOnly>
        <p className="mt-3 text-label text-ink-500">
          Sending this places no order and commits you to nothing.
        </p>
        <FormPrivacyNotice />
      </div>
    </form>
  );
}
