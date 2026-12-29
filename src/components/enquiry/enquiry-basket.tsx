"use client";

import { IndiaOnly, useIsUaeSite } from "@/components/enquiry/uae-site";
import { UAE_ENQUIRY_COUNTRIES } from "@/lib/region";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AttributionFields } from "@/components/analytics/attribution-fields";
import { attributionFromForm } from "@/lib/attribution";
import { useBasket, type BasketLine } from "@/components/enquiry/basket-provider";
import { RequirementForm } from "@/components/enquiry/requirement-form";
import { Button } from "@/components/ui/button";
import {
  Field,
  Fieldset,
  FormError,
  FormStateProvider,
  Honeypot,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form";
import { CONVERSION_EVENTS } from "@/lib/analytics";
import { pushConversion } from "@/lib/analytics-events";
import { formatMoney, gstAmountMinor } from "@/lib/money";
import { showInclusive, showPrice, statesTaxSeparately, type PriceDisplay } from "@/lib/price-display";
import { postJson } from "@/lib/csrf-client";
import { cn } from "@/lib/utils";
import { FormPrivacyNotice } from "@/components/ui/form-privacy-notice";

/**
 * The B2B enquiry basket and quote request.
 *
 * Only SKU and quantity are submitted. Totals shown here are an indicative
 * client-side sum for the customer's benefit; the server recomputes everything
 * from the catalogue, so the displayed figures carry no authority.
 */

const TIMELINES = [
  { value: "IMMEDIATE", label: "Immediately" },
  { value: "WITHIN_30_DAYS", label: "Within 30 days" },
  { value: "WITHIN_90_DAYS", label: "Within 90 days" },
  { value: "EXPLORING", label: "Still exploring options" },
];

type FieldErrors = Record<string, string[]>;

export function EnquiryBasket({
  prefill,
  preset,
  display,
}: {
  prefill: { contactName: string; contactEmail: string; companyName: string; phone: string };
  /** The product, SKU and quantity a visitor chose with "Get price & buy", resolved on the server. */
  preset?: { line: Omit<BasketLine, "quantity">; quantity: number } | null;
  /** The visitor's reading currency. Absent means rupees. The enquiry itself is always sent to us in rupees. */
  display?: PriceDisplay;
}) {
  const inRupees = statesTaxSeparately(display);
  const { lines, upsert, setQuantity, setNote, remove, clear, ready, totalQuantity } = useBasket();
  const router = useRouter();

  /*
   * "Get price & buy" arrives here with the choice in the address. It goes into the basket once, at the
   * quantity the visitor chose, and the address is then cleaned so a refresh does not add it again.
   */
  const presetApplied = useRef(false);
  const uae = useIsUaeSite();
  const [arrivedWith, setArrivedWith] = useState<string | null>(null);
  useEffect(() => {
    if (!ready || !preset || presetApplied.current) return;
    presetApplied.current = true;
    upsert(preset.line, preset.quantity);
    setArrivedWith(preset.line.sku);
    router.replace("/enquiry", { scroll: false });
  }, [ready, preset, upsert, router]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [correlationId, setCorrelationId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const indicativeTotal = lines.reduce(
    (sum, line) => sum + (line.unitPriceMinor ?? 0) * line.quantity,
    0,
  );
  const hasQuoteOnly = lines.some((line) => line.unitPriceMinor === null);
  const indicativeGst = lines.reduce(
    (sum, line) => sum + gstAmountMinor((line.unitPriceMinor ?? 0) * line.quantity, line.gstRatePercent ?? 18),
    0,
  );
  const chosen = lines.find((line) => line.sku === arrivedWith) ?? null;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lines.length === 0) return;

    setSubmitting(true);
    setFormError(null);
    setCorrelationId(null);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const userCountRaw = String(form.get("userCount") ?? "").trim();

    const payload = {
      contactName: String(form.get("contactName") ?? ""),
      companyName: String(form.get("companyName") ?? ""),
      contactEmail: String(form.get("contactEmail") ?? ""),
      contactPhone: String(form.get("contactPhone") ?? ""),
      gstin: String(form.get("gstin") ?? "").toUpperCase(),
      country: String(form.get("country") ?? "India"),
      city: String(form.get("city") ?? ""),
      ...(userCountRaw ? { userCount: Number(userCountRaw) } : {}),
      requirements: [
        String(form.get("requirements") ?? "").trim(),
        // What the visitor saw when they asked, so the quotation can be checked against it. Indicative, not a quote.
        chosen && chosen.unitPriceMinor !== null
          ? `Asked through "Get price & buy": ${chosen.quantity} x ${chosen.productName} (${chosen.sku}). Indicative subtotal shown: ${formatMoney(chosen.unitPriceMinor * chosen.quantity, chosen.currency)} + GST ${formatMoney(gstAmountMinor(chosen.unitPriceMinor * chosen.quantity, chosen.gstRatePercent ?? 18), chosen.currency)}.`
          : chosen
            ? `Asked through "Get price & buy": ${chosen.quantity} x ${chosen.productName} (${chosen.sku}). No price was shown for it.`
            : "",
      ]
        .filter(Boolean)
        .join("\n\n")
        .slice(0, 4000),
      timeline: String(form.get("timeline") ?? "EXPLORING"),
      website: String(form.get("website") ?? ""),
      attribution: attributionFromForm(form),
      items: lines.map((line) => ({
        sku: line.sku,
        quantity: line.quantity,
        ...(line.note ? { note: line.note } : {}),
      })),
    };

    const result = await postJson<{ reference: string }>("/api/enquiries", payload);
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error.message);
      setCorrelationId(result.error.correlationId ?? null);
      setFieldErrors(result.error.fieldErrors ?? {});
      document.getElementById("enquiry-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    /*
     * The conversion, counted here rather than on the confirmation page.
     *
     * This is the only point that knows the server accepted the enquiry: the
     * confirmation page performs no lookup by design, so it cannot tell a
     * reference it was handed from one somebody typed into the address bar,
     * and counting there would let a guessed URL report a sale. The reference
     * doubles as the key that stops one enquiry being counted twice.
     */
    pushConversion(CONVERSION_EVENTS.quoteFormSubmit, result.data.reference, {
      form: "enquiry_basket",
    });

    clear();
    router.push(`/enquiry/submitted?ref=${encodeURIComponent(result.data.reference)}`);
  }

  if (!ready) {
    return (
      <div className="py-16" role="status" aria-live="polite">
        <span className="text-sm text-ink-500">Loading your enquiry…</span>
      </div>
    );
  }

  /*
   * An empty basket is not a dead end.
   *
   * Every page's main button — "Get Enterprise Quote" — lands here, and most
   * people who press it have added nothing: they came from an advert for one
   * product and want its price. This used to answer them with "Your enquiry
   * basket is empty" and two links, and no field to type into. They wanted a
   * quotation and were shown a shopping instruction.
   *
   * So an empty basket shows the requirement form. Same action, same enquiry,
   * same reference as `/requirement`; the catalogue stays one link away for
   * anyone who did mean to build a basket.
   */
  if (lines.length === 0) {
    return (
      <div className="max-w-3xl" id="enquiry-form">
        <h2 className="text-[1.25rem]">Tell us what you need and we will quote it</h2>
        <p className="mt-2 mb-8 text-[16.5px] leading-relaxed text-ink-600">
          You have not added any products, and you do not have to. Name the product or describe
          the requirement below. Prefer to pick from the list?{" "}
          <Link href="/products" className="text-accent-700 underline underline-offset-2">
            Browse the catalogue
          </Link>
          .
        </p>
        <RequirementForm
          compact
          slots={1}
          source="enquiry_empty_basket"
          defaults={{
            contactName: prefill.contactName || undefined,
            contactEmail: prefill.contactEmail || undefined,
            contactPhone: prefill.phone || undefined,
            companyName: prefill.companyName || undefined,
          }}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
      <div className="min-w-0">
        {/* ------------------------------------------------ basket lines */}
        {chosen ? (
          <p className="mb-6 rounded-(--radius-md) border border-accent-700/30 bg-accent-50 p-4 text-[16px] leading-relaxed text-graphite-900">
            You chose {chosen.quantity} &times; {chosen.productName}. Send the form below and we reply with a written quotation
            for it. Nothing is charged or ordered by sending it.
          </p>
        ) : null}
        <section aria-labelledby="basket-heading" className="mb-10">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="basket-heading" className="text-[1.25rem]">
              Products ({lines.length})
            </h2>
            <button
              type="button"
              onClick={clear}
              className="text-[15px] font-medium text-ink-500 hover:text-danger-700 hover:underline"
            >
              Clear all
            </button>
          </div>

          <ul className="divide-y divide-line rounded-(--radius-lg) border border-line bg-white">
            {lines.map((line) => (
              <li key={line.sku} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold uppercase tracking-wide text-accent-700">
                      {line.brandName}
                    </p>
                    <h3 className="mt-1 text-[16.5px] font-semibold text-graphite-900">
                      <Link href={`/products/${line.productSlug}`} className="hover:underline">
                        {line.productName}
                      </Link>
                    </h3>
                    <p className="mt-1 text-[15px] text-ink-600">{line.variantName}</p>
                    <p className="mt-1 font-mono text-[12.5px] text-ink-500">{line.sku}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div>
                      <label
                        htmlFor={`qty-${line.sku}`}
                        className="mb-1 block text-[13.5px] font-medium text-ink-600"
                      >
                        Quantity
                      </label>
                      <input
                        id={`qty-${line.sku}`}
                        type="number"
                        min={1}
                        max={100000}
                        step={1}
                        value={line.quantity}
                        onChange={(event) => {
                          const parsed = Number.parseInt(event.target.value, 10);
                          setQuantity(line.sku, Number.isFinite(parsed) ? parsed : 1);
                        }}
                        className="h-10 w-24 rounded-(--radius-md) border border-line-strong px-2.5 text-sm tabular-nums"
                      />
                    </div>

                    <div className="min-w-24 text-right">
                      <p className="text-[13.5px] text-ink-500">Indicative</p>
                      <p className="text-[16.5px] font-semibold text-graphite-900">
                        {line.unitPriceMinor === null
                          ? "On quote"
                          : inRupees
                            ? formatMoney(line.unitPriceMinor * line.quantity, line.currency)
                            : showPrice(line.unitPriceMinor * line.quantity, line.gstRatePercent ?? 18, display)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => remove(line.sku)}
                      className="rounded-(--radius-sm) p-2 text-ink-500 hover:bg-danger-50 hover:text-danger-700"
                    >
                      <span className="sr-only">Remove {line.productName}</span>
                      <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path d="M7 2h6v2h4v2H3V4h4zM5 7h10l-.8 10.1a1 1 0 0 1-1 .9H6.8a1 1 0 0 1-1-.9z" />
                      </svg>
                    </button>
                  </div>
                </div>

                <details className="mt-3">
                  <summary className="cursor-pointer text-[13.5px] font-medium text-accent-700">
                    {line.note ? "Edit note" : "Add a note for this line"}
                  </summary>
                  <textarea
                    value={line.note ?? ""}
                    onChange={(event) => setNote(line.sku, event.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="Existing entitlements, required start date, edition preference…"
                    className="mt-2 w-full rounded-(--radius-md) border border-line-strong px-3 py-2 text-[15px]"
                  />
                </details>
              </li>
            ))}
          </ul>
        </section>

        {/* -------------------------------------------------------- form */}
        <section id="enquiry-form" className="scroll-mt-32">
          <h2 className="text-[1.25rem]">Request Enterprise Quote</h2>
          <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-ink-600">
            Tell us who to send the quotation to. We reply with a written, itemised
            quotation — not an automated price list.
          </p>

          <FormStateProvider fieldErrors={fieldErrors}>
            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-8">
              <AttributionFields />
            {formError ? (
              <FormError>
                {formError}
                {correlationId ? (
                  <span className="mt-1 block font-mono text-[12.5px]">Reference: {correlationId}</span>
                ) : null}
              </FormError>
            ) : null}

            <Fieldset legend="Your details">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="contactName" label="Full name" required>
<Input
                      name="contactName"
                      autoComplete="name"
                      defaultValue={prefill.contactName}
                      required
                    />
</Field>
                <Field name="companyName" label="Company name" required>
<Input
                      name="companyName"
                      autoComplete="organization"
                      defaultValue={prefill.companyName}
                      required
                    />
</Field>
                <Field name="contactEmail" label="Business email" required>
<Input
                      name="contactEmail"
                      type="email"
                      autoComplete="email"
                      defaultValue={prefill.contactEmail}
                      required
                    />
</Field>
                <Field name="contactPhone" label="Phone" required>
<Input
                      name="contactPhone"
                      type="tel"
                      autoComplete="tel"
                      defaultValue={prefill.phone}
                      required
                    />
</Field>
              </div>
            </Fieldset>

            <Fieldset
              legend="Billing and location"
              description="GSTIN is optional, but providing it now means every invoice carries it correctly from the start."
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <IndiaOnly>
                <Field name="gstin"
                  label="GSTIN"
                  hint="15 characters"
                >
<Input
                      name="gstin"
                      maxLength={15}
                      placeholder="22AAAAA0000A1ZC"
                      className="uppercase"
                    />
</Field>
                </IndiaOnly>
                <Field name="city" label="City">
<Input
                      name="city"
                      autoComplete="address-level2"
                    />
</Field>
                {uae ? (
                  <Field name="country" label="Country" required>
                    <Select name="country" required defaultValue="">
                      <option value="" disabled>
                        Select your country
                      </option>
                      {UAE_ENQUIRY_COUNTRIES.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ) : (
                <Field name="country" label="Country" required>
<Input
                      name="country"
                      defaultValue="India"
                      autoComplete="country-name"
                      required
                    />
</Field>
                )}
              </div>
            </Fieldset>

            <Fieldset legend="About the requirement">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="userCount"
                  label="Total number of users"
                  hint="Across the whole organisation, if known"
                >
<Input
                      name="userCount"
                      type="number"
                      min={1}
                      max={1000000}
                    />
</Field>
                <Field name="timeline" label="Expected purchase timeline">
<Select name="timeline" defaultValue="EXPLORING">
                      {TIMELINES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
</Field>
              </div>
              <Field name="requirements"
                label="Requirements and context"
                hint="Existing licences, renewal dates, deployment needs, or anything else that affects the quotation."
              >
<Textarea
                    name="requirements"
                    rows={5}
                    maxLength={4000}
                  />
</Field>
            </Fieldset>

            {/* Honeypot: hidden from people, tempting to bots. */}
            <Honeypot />

            <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
              <Button type="submit" size="lg" disabled={submitting} progress={submitting}>
                {submitting ? "Submitting…" : "Request Enterprise Quote"}
              </Button>
              <FormPrivacyNotice purpose="prepare and send your quotation" className="" />
            </div>
            </form>
          </FormStateProvider>
        </section>
      </div>

      {/* ---------------------------------------------------------- summary */}
      <aside className="min-w-0 lg:sticky lg:top-32 lg:self-start">
        <div className="rounded-(--radius-lg) border border-line bg-white">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[16.5px] font-semibold text-graphite-900">Enquiry summary</h2>
          </div>
          <dl className="space-y-3 px-5 py-4 text-[15px]">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">Line items</dt>
              <dd className="font-medium text-graphite-900">{lines.length}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">Total quantity</dt>
              <dd className="font-medium tabular-nums text-graphite-900">{totalQuantity}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-3">
              <dt className="text-ink-500">{inRupees ? "Indicative subtotal" : "Indicative total"}</dt>
              <dd className={cn("font-semibold text-graphite-900", hasQuoteOnly && "text-[15px]")}>
                {indicativeTotal > 0 ? (inRupees ? formatMoney(indicativeTotal) : showInclusive(indicativeTotal + indicativeGst, display)) : "—"}
              </dd>
            </div>
            {indicativeTotal > 0 && inRupees ? (
              <>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Indicative GST</dt>
                  <dd className="font-medium tabular-nums text-graphite-900">{formatMoney(indicativeGst)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Indicative total incl. GST</dt>
                  <dd className="font-semibold tabular-nums text-graphite-900">{formatMoney(indicativeTotal + indicativeGst)}</dd>
                </div>
              </>
            ) : null}
          </dl>
          <div className="border-t border-line bg-surface-muted px-5 py-4">
            <p className="text-[13.5px] leading-relaxed text-ink-600">
              {hasQuoteOnly
                ? "Some items in this enquiry are quoted against configuration, so no subtotal can be shown for them."
                : inRupees
                  ? "Indicative only: the subtotal is before GST, and the GST line is added for your reference."
                  : "Indicative only: converted from our rupee price list at the rate we publish."}{" "}
              Final pricing is confirmed on the written quotation.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-(--radius-lg) border border-line bg-graphite-900 p-5 text-white">
          <p className="text-[16px] font-semibold">Prefer to talk it through?</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-graphite-200">
            Complex or multi-brand requirements are often faster to scope in a conversation.
          </p>
          <Link
            href="/contact"
            className="mt-3 inline-flex h-10 items-center justify-center rounded-(--radius-md) border border-white/30 px-4 text-[15px] font-medium text-white hover:bg-white/10"
          >
            Contact enterprise sales
          </Link>
        </div>
      </aside>
    </div>
  );
}
