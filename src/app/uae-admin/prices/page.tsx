import type { Metadata } from "next";
import Link from "next/link";

import { saveUaePrices } from "@/app/uae-admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { Input, Select } from "@/components/ui/form";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { dirhamField } from "@/lib/admin/uae-price-rows";
import { requireUaeStaff } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { formatTerm } from "@/lib/money";

export const metadata: Metadata = { title: "UAE prices" };

const PAGE_SIZE = 50;

type PageProps = { searchParams: Promise<{ q?: string; brand?: string; page?: string }> };

/**
 * One table for every UAE price: type the dirham figure and save the page.
 *
 * Dirhams, before VAT. An empty list price means "price on request".
 */
export default async function AdminPricesPage({ searchParams }: PageProps) {
  await requireUaeStaff();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const q = (params.q ?? "").trim();
  const brand = (params.brand ?? "").trim();

  const where = {
    deletedAt: null,
    product: { status: "ACTIVE" as const, deletedAt: null, ...(brand ? { brand: { slug: brand } } : {}) },
    ...(q
      ? {
          OR: [
            { sku: { contains: q, mode: "insensitive" as const } },
            { product: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [brands, total, variants] = await Promise.all([
    prisma.brand.findMany({ where: { deletedAt: null, products: { some: { deletedAt: null } } }, orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    prisma.productVariant.count({ where: where }),
    prisma.productVariant.findMany({
      where: where,
      orderBy: [{ product: { brand: { name: "asc" } } }, { product: { name: "asc" } }, { termMonths: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        sku: true,
        name: true,
        termMonths: true,
        uaePrice: { select: { listFils: true, saleFils: true, vatPercent: true } },
        product: { select: { id: true, name: true, brand: { select: { name: true } } } },
      },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl">UAE prices (AED)</h1>
        <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-600">
          Set the price of any product on techzoid.ae. Amounts are in dirhams (AED), before VAT, and are separate from the Indian
          rupee prices. Leave the list price empty for &ldquo;price on request&rdquo;, and leave the sale price empty unless there is
          a real offer. Every change is kept in the history.
        </p>
      </header>

      <form method="get" role="search" className="flex flex-wrap items-end gap-3">
        <label className="block text-[13px] font-medium text-ink-700">
          Search
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Product name or SKU"
            className="mt-1 block h-11 w-64 rounded-(--radius-md) border border-line-strong bg-white px-3 text-sm"
          />
        </label>
        <label className="block text-[13px] font-medium text-ink-700">
          Brand
          <Select name="brand" defaultValue={brand} className="mt-1 w-56">
            <option value="">All brands</option>
            {brands.map((entry) => (
              <option key={entry.slug} value={entry.slug}>
                {entry.name}
              </option>
            ))}
          </Select>
        </label>
        <button type="submit" className="h-11 rounded-(--radius-md) bg-graphite-900 px-4 text-sm font-medium text-white hover:bg-graphite-800">
          Filter
        </button>
        <span className="pb-3 text-[13px] text-ink-600">
          {total} price{total === 1 ? "" : "s"}
        </span>
      </form>

      {variants.length === 0 ? (
        <EmptyState title="No prices found" description="Try a different search or brand." />
      ) : (
        <AdminForm action={saveUaePrices} submitLabel="Save prices on this page" pendingLabel="Saving…">
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Option</Th>
                  <Th>List price (AED)</Th>
                  <Th>Sale price (AED)</Th>
                  <Th>VAT %</Th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant) => (
                  <Tr key={variant.id}>
                    <Td>
                      <Link href={`/admin/prices`} className="font-medium text-graphite-900 hover:underline">
                        {variant.product.name}
                      </Link>
                      <span className="block text-[12.5px] text-ink-500">{variant.product.brand.name}</span>
                    </Td>
                    <Td>
                      <span className="block text-[13.5px]">{variant.name}</span>
                      <span className="block font-mono text-[12px] text-ink-500">
                        {variant.sku} · {formatTerm(variant.termMonths)}
                      </span>
                    </Td>
                    <Td>
                      <Input
                        name={`list_${variant.id}`}
                        defaultValue={dirhamField(variant.uaePrice?.listFils ?? null)}
                        inputMode="decimal"
                        aria-label={`List price for ${variant.sku}`}
                        className="w-36"
                      />
                    </Td>
                    <Td>
                      <Input
                        name={`sale_${variant.id}`}
                        defaultValue={dirhamField(variant.uaePrice?.saleFils ?? null)}
                        inputMode="decimal"
                        aria-label={`Sale price for ${variant.sku}`}
                        className="w-36"
                      />
                    </Td>
                    <Td>
                      <Input
                        name={`vat_${variant.id}`}
                        defaultValue={String(variant.uaePrice?.vatPercent ?? 5)}
                        inputMode="numeric"
                        aria-label={`VAT percent for ${variant.sku}`}
                        className="w-20"
                      />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        </AdminForm>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        buildHref={(target) => {
          const query = new URLSearchParams();
          if (q) query.set("q", q);
          if (brand) query.set("brand", brand);
          if (target > 1) query.set("page", String(target));
          const text = query.toString();
          return text ? `/admin/prices?${text}` : "/admin/prices";
        }}
      />

    </div>
  );
}
