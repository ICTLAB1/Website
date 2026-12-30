import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { AdminForm } from "@/components/admin/admin-form";
import { StatusBadge } from "@/components/ui/badge";
import { Field } from "@/components/ui/form";
import { addUaeQuoteLine, saveUaeQuote, setUaeQuoteStatus } from "@/app/uae-admin/quote-actions";
import { allowedUaeQuoteMoves, lineNet, quoteAsText, quoteTotals, sendProblems, UAE_QUOTE_LABELS } from "@/lib/admin/uae-quote";
import { dirhamField } from "@/lib/admin/uae-price-rows";
import { requireUaeStaff } from "@/lib/auth/guards";
import { formatMoney } from "@/lib/money";
import { getUaeQuote } from "@/lib/queries/uae-admin";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Quotation" };

type PageProps = { params: Promise<{ reference: string }> };

const cell = "h-10 w-full rounded-(--radius-md) border border-line-strong bg-white px-2 text-[13px] tabular-nums";

export default async function UaeQuotePage({ params }: PageProps) {
  await requireUaeStaff();
  const { reference } = await params;
  const quote = await getUaeQuote(reference);
  if (!quote) notFound();

  const editable = quote.status === "DRAFT";
  const totals = quoteTotals(quote.items);
  const problems = sendProblems(quote.items);
  const moves = allowedUaeQuoteMoves(quote.status);

  return (
    <div className="space-y-8">
      <header>
        <Link href="/admin/quotes" className="text-[13px] text-accent-700 hover:underline">
          &larr; Quotations
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-mono text-2xl">{quote.reference}</h1>
          <StatusBadge status={quote.status} />
        </div>
        <p className="mt-1.5 text-[13px] text-ink-500">
          For {quote.customerName}, {quote.companyName} ({quote.customerEmail}). Made {formatDateTime(quote.createdAt)}
          {quote.sentAt ? `; marked sent ${formatDateTime(quote.sentAt)}` : ""}.
          {quote.enquiry ? (
            <>
              {" "}
              From enquiry{" "}
              <Link href={`/admin/enquiries/${quote.enquiry.reference}`} className="font-mono text-accent-700 hover:underline">
                {quote.enquiry.reference}
              </Link>
              .
            </>
          ) : null}
        </p>
      </header>

      <section className="rounded-(--radius-lg) border border-line bg-white p-5">
        <h2 className="mb-1 text-[15px] font-semibold text-graphite-900">Lines</h2>
        <p className="mb-4 text-[13px] text-ink-600">
          {editable
            ? "Prices are in dirhams, before VAT. A line from a product with a UAE price starts at that price; type any other price yourself."
            : "This quotation has been sent, so it can no longer be edited."}
        </p>
        {editable ? (
          <AdminForm action={saveUaeQuote} submitLabel="Save quotation" pendingLabel="Saving…" hidden={{ reference: quote.reference }}>
            <div className="scroll-x">
              <table className="w-full min-w-[56rem] text-left text-[13px]">
                <thead>
                  <tr className="text-ink-500">
                    <th className="pb-2 pr-3 font-medium">Product</th>
                    <th className="pb-2 pr-3 font-medium">Qty</th>
                    <th className="pb-2 pr-3 font-medium">Unit price (AED)</th>
                    <th className="pb-2 pr-3 font-medium">Discount (AED)</th>
                    <th className="pb-2 pr-3 font-medium">VAT %</th>
                    <th className="pb-2 pr-3 text-right font-medium">Line before VAT</th>
                    <th className="pb-2 font-medium">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((item) => (
                    <tr key={item.id} className="border-t border-line align-top">
                      <td className="py-2 pr-3">
                        {item.productName}
                        <span className="block font-mono text-[11px] text-ink-500">{item.sku}</span>
                      </td>
                      <td className="w-20 py-2 pr-3">
                        <input name={`qty_${item.id}`} aria-label={`Quantity for ${item.productName}`} defaultValue={item.quantity} inputMode="numeric" className={cell} />
                      </td>
                      <td className="w-36 py-2 pr-3">
                        <input name={`unit_${item.id}`} aria-label={`Unit price for ${item.productName}`} defaultValue={item.unitFils ? dirhamField(item.unitFils) : ""} placeholder="0" inputMode="decimal" className={cell} />
                      </td>
                      <td className="w-32 py-2 pr-3">
                        <input name={`disc_${item.id}`} aria-label={`Discount for ${item.productName}`} defaultValue={item.discountFils ? dirhamField(item.discountFils) : ""} inputMode="decimal" className={cell} />
                      </td>
                      <td className="w-20 py-2 pr-3">
                        <input name={`vat_${item.id}`} aria-label={`VAT for ${item.productName}`} defaultValue={item.vatPercent} inputMode="numeric" className={cell} />
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums">{formatMoney(lineNet(item), "AED")}</td>
                      <td className="py-2">
                        <input type="checkbox" name={`remove_${item.id}`} aria-label={`Remove ${item.productName}`} className="size-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="validUntil" label="Valid until" hint="Leave empty for no date.">
                <input type="date" name="validUntil" defaultValue={quote.validUntil?.toISOString().slice(0, 10) ?? ""} className={cell} />
              </Field>
              <Field name="paymentTerms" label="Payment terms" hint="As agreed with the customer, in your own words.">
                <input name="paymentTerms" maxLength={500} defaultValue={quote.paymentTerms ?? ""} className={cell} />
              </Field>
            </div>
            <Field name="notes" label="Notes for the customer">
              <textarea name="notes" rows={3} maxLength={4000} defaultValue={quote.notes ?? ""} className="w-full rounded-(--radius-md) border border-line-strong bg-white p-2 text-[13px]" />
            </Field>
          </AdminForm>
        ) : (
          <table className="w-full min-w-[40rem] text-left text-[13px]">
            <thead>
              <tr className="text-ink-500">
                <th className="pb-2 pr-3 font-medium">Product</th>
                <th className="pb-2 pr-3 font-medium">Qty</th>
                <th className="pb-2 pr-3 font-medium">Unit price</th>
                <th className="pb-2 pr-3 font-medium">Discount</th>
                <th className="pb-2 pr-3 font-medium">VAT</th>
                <th className="pb-2 text-right font-medium">Line before VAT</th>
              </tr>
            </thead>
            <tbody>
              {quote.items.map((item) => (
                <tr key={item.id} className="border-t border-line">
                  <td className="py-2 pr-3">
                    {item.productName}
                    <span className="block font-mono text-[11px] text-ink-500">{item.sku}</span>
                  </td>
                  <td className="py-2 pr-3 tabular-nums">{item.quantity}</td>
                  <td className="py-2 pr-3 tabular-nums">{formatMoney(item.unitFils, "AED")}</td>
                  <td className="py-2 pr-3 tabular-nums">{item.discountFils ? formatMoney(item.discountFils, "AED") : "—"}</td>
                  <td className="py-2 pr-3 tabular-nums">{item.vatPercent}%</td>
                  <td className="py-2 text-right tabular-nums">{formatMoney(lineNet(item), "AED")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <dl className="mt-5 ml-auto max-w-xs space-y-1.5 border-t border-line pt-4 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-ink-600">Subtotal (before VAT)</dt>
            <dd className="tabular-nums">{formatMoney(totals.subtotal, "AED")}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-600">VAT</dt>
            <dd className="tabular-nums">{formatMoney(totals.vat, "AED")}</dd>
          </div>
          <div className="flex justify-between text-[15px] font-semibold text-graphite-900">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(totals.total, "AED")}</dd>
          </div>
        </dl>
        <p className="mt-3 text-[12px] text-ink-500">Saved figures only: after changing a price, save before you read the totals.</p>
      </section>

      {editable ? (
        <section className="rounded-(--radius-lg) border border-line bg-white p-5">
          <h2 className="mb-1 text-[15px] font-semibold text-graphite-900">Add a line</h2>
          <p className="mb-4 text-[13px] text-ink-600">
            Enter a SKU to use that product option and its UAE price, or leave the SKU empty and type a name and a price for a custom line.
          </p>
          <AdminForm action={addUaeQuoteLine} submitLabel="Add line" pendingLabel="Adding…" variant="outline" hidden={{ reference: quote.reference }} compact>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field name="sku" label="SKU">
                <input name="sku" className={cell} />
              </Field>
              <Field name="name" label="Name (custom line)">
                <input name="name" maxLength={200} className={cell} />
              </Field>
              <Field name="quantity" label="Quantity">
                <input name="quantity" defaultValue="1" inputMode="numeric" className={cell} />
              </Field>
              <Field name="unit" label="Unit price (AED)" hint="Empty uses the UAE price.">
                <input name="unit" inputMode="decimal" className={cell} />
              </Field>
            </div>
          </AdminForm>
        </section>
      ) : null}

      <section className="rounded-(--radius-lg) border border-line bg-white p-5">
        <h2 className="mb-1 text-[15px] font-semibold text-graphite-900">Status</h2>
        <p className="mb-4 max-w-2xl text-[13px] text-ink-600">
          Marking a quotation as sent does not email the customer. Copy the text below into your own email, then mark it sent.
        </p>
        {moves.length === 0 ? (
          <p className="text-[13px] text-ink-600">This quotation is {UAE_QUOTE_LABELS[quote.status].toLowerCase()} and is closed.</p>
        ) : (
          <div className="space-y-3">
            {quote.status === "DRAFT" && problems.length > 0 ? (
              <ul className="list-disc pl-5 text-[13px] text-ink-700">
                {problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            ) : null}
            <div className="flex flex-wrap gap-3">
              {moves.map((to) => (
                <AdminForm
                  key={to}
                  action={setUaeQuoteStatus}
                  submitLabel={`Mark ${UAE_QUOTE_LABELS[to].toLowerCase()}`}
                  pendingLabel="Saving…"
                  variant={to === "SENT" || to === "ACCEPTED" ? "primary" : "outline"}
                  hold={false}
                  hidden={{ reference: quote.reference, to }}
                  compact
                />
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-(--radius-lg) border border-line bg-white p-5">
        <h2 className="mb-3 text-[15px] font-semibold text-graphite-900">Text for your email</h2>
        <textarea readOnly rows={14} value={quoteAsText(quote)} aria-label="Quotation as plain text" className="w-full rounded-(--radius-md) border border-line-strong bg-graphite-50 p-3 font-mono text-[12px]" />
      </section>
    </div>
  );
}
