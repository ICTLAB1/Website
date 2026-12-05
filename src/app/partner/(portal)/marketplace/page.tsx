import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/states";
import { placeResellerOrder } from "@/app/partner/actions";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { applyTierDiscount } from "@/lib/reseller/pricing";
import { currentRates, inBillingCurrency, marketplaceProducts, resellerForCompany } from "@/lib/reseller/service";

export const metadata = { title: "Marketplace" };

export default async function PartnerMarketplace({ searchParams }: { searchParams: Promise<{ reorder?: string }> }) {
  const { reorder } = await searchParams;
  const user = await requireUser("/partner/marketplace");
  const account = await resellerForCompany(user.companyId);
  if (!account) return null;
  const discountBps = account.tier?.discountBps ?? 0;
  const currency = account.billingCurrency;
  const rates = await currentRates();
  const unitIn = (inr: number) => inBillingCurrency(inr, currency, rates);
  const [products, customers] = await Promise.all([
    marketplaceProducts(),
    prisma.resellerCustomer.findMany({ where: { resellerId: account.id, deletedAt: null, agreementAcceptedAt: { not: null } }, orderBy: { name: "asc" }, select: { id: true, name: true, tenantDomain: true } }),
  ]);
  const canOrder = account.status === "APPROVED";
  // "Order the same again": seats prefilled from one of this reseller's own earlier orders.
  const previous = reorder ? await prisma.resellerOrder.findFirst({ where: { reference: reorder, resellerId: account.id }, select: { customerId: true, lines: { select: { variantId: true, seats: true } } } }) : null;
  const prefill = new Map((previous?.lines ?? []).flatMap((l) => (l.variantId ? [[l.variantId, l.seats] as const] : [])));

  if (products.length === 0) return <EmptyState title="Nothing to order yet" description="Microsoft subscriptions will appear here once they are priced in the catalogue." />;

  return (
    <AdminForm action={placeResellerOrder} submitLabel="Place order" pendingLabel="Placing…">
      <div className="mb-5 grid gap-4 rounded-(--radius-lg) border border-line bg-white p-5 sm:grid-cols-2">
        <Field label="Order for" name="customerId" required hint={customers.length === 0 ? "Add a customer and record their Microsoft agreement first." : undefined}>
          <Select name="customerId" required defaultValue={previous?.customerId ?? ""}>
            <option value="" disabled>Choose a customer</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.tenantDomain})</option>)}
          </Select>
        </Field>
        <div className="space-y-4"><Field label="Your PO or reference" name="customerRef" hint="Shown on your orders and exports."><Input name="customerRef" maxLength={60} /></Field><Field label="Order note" name="note"><Textarea name="note" rows={2} maxLength={1000} /></Field></div>
      </div>
      <p className="mb-3 text-[15px] text-ink-500">
        Prices are per seat in {currency}{account.taxMode === "ZERO_RATED" ? ", with no Indian GST (supplies billed abroad are exports; you account for any local tax)" : ", excluding GST"}{discountBps ? `, after your ${account.tier?.name} tier discount` : ""}. Enter seats against the plans you want.
      </p>
      <div className="space-y-5">
        {products.map((product) => (
          <section key={product.id} className="rounded-(--radius-lg) border border-line bg-white">
            <h2 className="border-b border-line px-5 py-3 text-[16.5px] font-semibold text-graphite-900">{product.name}</h2>
            <ul className="divide-y divide-line">
              {product.variants.map((variant) => (
                <li key={variant.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[16px]">
                  <div className="min-w-0">
                    <p className="font-medium text-graphite-900">{variant.name}</p>
                    <p className="text-[13.5px] text-ink-500">{variant.sku}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    {unitIn(variant.listUnitMinor) == null ? <p className="text-[15px] text-ink-500">Not available in {currency}</p> : (
                      <>
                        {discountBps ? <p className="text-[13.5px] text-ink-400 line-through">{formatMoney(unitIn(variant.listUnitMinor)!, currency)}</p> : null}
                        <p className="font-semibold">{formatMoney(applyTierDiscount(unitIn(variant.listUnitMinor)!, discountBps), currency)}</p>
                      </>
                    )}
                  </div>
                  <label className="flex items-center gap-2 text-[15px] text-ink-600">
                    Seats
                    <Input name={`seats_${variant.id}`} type="number" min={0} max={10000} step={1} inputMode="numeric" disabled={!canOrder || unitIn(variant.listUnitMinor) == null} defaultValue={prefill.get(variant.id) ?? ""} className="w-24" />
                  </label>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AdminForm>
  );
}
