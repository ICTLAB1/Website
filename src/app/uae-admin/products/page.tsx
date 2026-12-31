import Link from "next/link";
import type { Metadata } from "next";

import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { requireUaeStaff } from "@/lib/auth/guards";
import { listUaeProducts, priceCoverage } from "@/lib/queries/uae-admin";

export const metadata: Metadata = { title: "Products" };

type PageProps = { searchParams: Promise<{ q?: string; brand?: string; category?: string; page?: string }> };

const select = "h-11 rounded-(--radius-md) border border-line-strong bg-white px-3 text-sm";

export default async function UaeProductsPage({ searchParams }: PageProps) {
  await requireUaeStaff();
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const { items, total, brands, categories, totalPages } = await listUaeProducts({
    q: params.q,
    brand: params.brand,
    category: params.category,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl">Products</h1>
        <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-600">
          {total} live {total === 1 ? "product" : "products"}. The catalogue is shared with the Indian site, so names and descriptions are shown here
          but changed in the Indian admin. What belongs to techzoid.ae is the dirham price of each option, which you set under Prices.
        </p>
      </header>

      <form method="get" role="search" className="flex flex-wrap gap-2">
        <label htmlFor="product-search" className="sr-only">
          Search products
        </label>
        <input id="product-search" type="search" name="q" defaultValue={params.q ?? ""} placeholder="Product name or SKU" className={`${select} w-64`} />
        <label htmlFor="product-brand" className="sr-only">
          Brand
        </label>
        <select id="product-brand" name="brand" defaultValue={params.brand ?? ""} className={select}>
          <option value="">All brands</option>
          {brands.map((brand) => (
            <option key={brand.slug} value={brand.slug}>
              {brand.name}
            </option>
          ))}
        </select>
        <label htmlFor="product-category" className="sr-only">
          Category
        </label>
        <select id="product-category" name="category" defaultValue={params.category ?? ""} className={select}>
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        <button type="submit" className="h-11 rounded-(--radius-md) bg-graphite-900 px-4 text-sm font-medium text-white hover:bg-graphite-800">
          Filter
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState title="No products found" description="Try a different search or filter." />
      ) : (
        <>
          <TableWrap>
            <Table className="min-w-[44rem]">
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Brand</Th>
                  <Th>Category</Th>
                  <Th>Options with a UAE price</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((product) => {
                  const { priced, total: options } = priceCoverage(product.variants);
                  return (
                    <Tr key={product.id}>
                      <Td className="font-medium text-graphite-900">
                        <Link href={`/admin/products/${product.slug}`} className="text-accent-700 hover:underline">
                          {product.name}
                        </Link>
                      </Td>
                      <Td className="text-[13px]">{product.brand.name}</Td>
                      <Td className="text-[13px]">{product.category.name}</Td>
                      <Td className="tabular-nums text-[13px]">
                        {priced} of {options}
                        {priced === 0 ? <span className="ml-2 text-ink-500">price on request</span> : null}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </TableWrap>
          <Pagination
            page={page > 0 ? page : 1}
            totalPages={totalPages}
            buildHref={(target) => {
              const query = new URLSearchParams();
              if (params.q) query.set("q", params.q);
              if (params.brand) query.set("brand", params.brand);
              if (params.category) query.set("category", params.category);
              if (target > 1) query.set("page", String(target));
              const search = query.toString();
              return search ? `/admin/products?${search}` : "/admin/products";
            }}
          />
        </>
      )}
    </div>
  );
}
