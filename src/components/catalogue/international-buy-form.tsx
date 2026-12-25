"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Fieldset, FormError, FormStateProvider, Honeypot, Input, Textarea } from "@/components/ui/form";
import { postJson } from "@/lib/csrf-client";
import { formatMoney } from "@/lib/money";
import { INTERNATIONAL_FEE_LABEL, INTERNATIONAL_FEE_PERCENT, overseasTotals } from "@/lib/international-checkout";
import type { CountryOption } from "@/lib/countries";

/**
 * Buying from outside India, paid by card through Stripe.
 *
 * The figures shown are a preview for the buyer. The request carries the SKU, the quantity and who is
 * buying; the server prices from the catalogue and the exchange rate, adds the fee, and tells Stripe what to
 * charge, so nothing displayed or edited here decides what is paid. The fee is shown as its own line before
 * the button, and the button states the total it will charge.
 */
export function InternationalBuyForm({
  sku,
  productName,
  variantName,
  unitPriceMinor,
  currency,
  countries,
  initialQuantity,
  prefill,
}: {
  sku: string;
  productName: string;
  variantName: string;
  /** One unit in `currency`, converted on the server. */
  unitPriceMinor: number;
  currency: "USD" | "AED";
  countries: CountryOption[];
  initialQuantity: number;
  prefill: { contactName: string; contactEmail: string; companyName: string; phone: string };
}) {
  const [quantity, setQuantity] = useState(initialQuantity);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [correlationId, setCorrelationId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const totals = overseasTotals([unitPriceMinor * quantity]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setCorrelationId(null);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const result = await postJson<{ reference: string; payment: { checkoutUrl: string } | null }>(
      "/api/orders/international",
      {
        sku,
        quantity,
        contactName: String(form.get("contactName") ?? ""),
        companyName: String(form.get("companyName") ?? ""),
        contactEmail: String(form.get("contactEmail") ?? ""),
        contactPhone: String(form.get("contactPhone") ?? ""),
        country: String(form.get("country") ?? ""),
        taxId: String(form.get("taxId") ?? ""),
        billingAddress: String(form.get("billingAddress") ?? ""),
        currency,
        website: String(form.get("website") ?? ""),
      },
    );

    if (!result.ok) {
      setPending(false);
      setError(result.error.message);
      setCorrelationId(result.error.correlationId ?? null);
      setFieldErrors(result.error.fieldErrors ?? {});
      return;
    }
    if (!result.data.payment) {
      setPending(false);
      setError("Your order was received but the payment page could not be opened. Please contact us and we will help you pay.");
      return;
    }
    // Stripe's hosted page; the return address was fixed by the server.
    window.location.assign(result.data.payment.checkoutUrl);
  }

  return (
    <FormStateProvider fieldErrors={fieldErrors}>
      <form onSubmit={onSubmit} noValidate className="space-y-8">
        {error ? (
          <FormError>
            {error}
            {correlationId ? <span className="mt-1 block font-mono text-label">Reference: {correlationId}</span> : null}
          </FormError>
        ) : null}

        <section className="rounded-(--radius-lg) border border-line bg-white p-5">
          <h2 className="text-body font-semibold text-graphite-900">{productName}</h2>
          <p className="mt-1 text-meta text-ink-600">{variantName}</p>
          <p className="mt-1 font-mono text-label text-ink-500">{sku}</p>

          <div className="mt-5 flex flex-wrap items-end gap-4">
            <div className="w-32">
              <label htmlFor="buy-quantity" className="mb-1.5 block text-meta font-medium text-ink-800">
                Quantity
              </label>
              <input
                id="buy-quantity"
                type="number"
                min={1}
                max={10000}
                step={1}
                value={quantity}
                onChange={(event) => {
                  const parsed = Number.parseInt(event.target.value, 10);
                  setQuantity(Number.isFinite(parsed) ? Math.min(10000, Math.max(1, parsed)) : 1);
                }}
                className="h-11 w-full rounded-(--radius-md) border border-line-strong px-3 text-sm tabular-nums"
              />
            </div>
            <dl className="flex-1 rounded-(--radius-md) bg-surface-muted px-4 py-3 text-meta">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-500">Goods</dt>
                <dd className="tabular-nums">{formatMoney(totals.subtotalMinor, currency)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-500">
                  {INTERNATIONAL_FEE_LABEL} ({INTERNATIONAL_FEE_PERCENT}%)
                </dt>
                <dd className="tabular-nums">{formatMoney(totals.feeMinor, currency)}</dd>
              </div>
              <div className="mt-1 flex justify-between gap-3 border-t border-line pt-1 font-semibold text-graphite-900">
                <dt>Total to pay</dt>
                <dd className="tabular-nums">{formatMoney(totals.totalMinor, currency)}</dd>
              </div>
            </dl>
          </div>
          <p className="mt-3 text-label leading-relaxed text-ink-500">
            Prices for customers outside India are in {currency} with no Indian GST. The {INTERNATIONAL_FEE_PERCENT}%{" "}
            {INTERNATIONAL_FEE_LABEL.toLowerCase()} is added to every online card order and is shown before you pay.
          </p>
        </section>

        <Fieldset legend="Your details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="contactName" required>
              <Input name="contactName" autoComplete="name" defaultValue={prefill.contactName} required />
            </Field>
            <Field label="Company name" name="companyName" required hint="As it should appear on the invoice.">
              <Input name="companyName" autoComplete="organization" defaultValue={prefill.companyName} required />
            </Field>
            <Field label="Business email" name="contactEmail" required>
              <Input name="contactEmail" type="email" autoComplete="email" defaultValue={prefill.contactEmail} required />
            </Field>
            <Field label="Phone" name="contactPhone" required hint="With country code.">
              <Input name="contactPhone" type="tel" autoComplete="tel" defaultValue={prefill.phone} required />
            </Field>
          </div>
        </Fieldset>

        <Fieldset legend="Invoicing">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Country" name="country" required>
              <select
                name="country"
                required
                defaultValue=""
                autoComplete="country"
                className="h-11 w-full rounded-(--radius-md) border border-line-strong bg-white px-3 text-sm"
              >
                <option value="" disabled>
                  Choose your country
                </option>
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tax or VAT number" name="taxId" hint="Optional">
              <Input name="taxId" maxLength={64} />
            </Field>
          </div>
          <Field label="Billing address" name="billingAddress">
            <Textarea name="billingAddress" rows={3} maxLength={400} autoComplete="street-address" />
          </Field>
        </Fieldset>

        <Honeypot />

        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Opening secure payment…" : `Pay ${formatMoney(totals.totalMinor, currency)} by card`}
          </Button>
          <p className="max-w-md text-label leading-relaxed text-ink-500">
            You are taken to Stripe&rsquo;s own secure payment page; your card details never reach this site. See our{" "}
            <Link href="/terms" className="text-accent-700 underline underline-offset-2">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/refund-policy" className="text-accent-700 underline underline-offset-2">
              refund policy
            </Link>
            .
          </p>
        </div>
      </form>
    </FormStateProvider>
  );
}
