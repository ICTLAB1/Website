import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { requireUaeStaff } from "@/lib/auth/guards";
import { formatMoney, formatTerm } from "@/lib/money";
import { getUaeProduct, priceCoverage } from "@/lib/queries/uae-admin";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Product" };

type PageProps = { params: Promise<{ slug: string }> };

export default async function UaeProductPage({ params }: PageProps) {
  await requireUaeStaff();
  const { slug } = await params;
  const product = await getUaeProduct(slug);
  if (!product) notFound();
  const { priced, total } = priceCoverage(product.variants);

  return (
    <div className="space-y-8">
      <header>
        <Link href="/admin/products" className="text-[13px] text-accent-700 hover:underline">
          &larr; Products
        </Link>
        <h1 className="mt-2 text-2xl">{product.name}</h1>
        <p className="mt-1.5 text-[13px] text-ink-500">
          {product.brand.name} &middot; {product.category.name} &middot; {priced} of {total} options have a UAE price
        </p>
      </header>

      <section className="rounded-(--radius-lg) border border-line bg-white p-5">
        <h2 className="text-[15px] font-semibold text-graphite-900">About this product</h2>
        <p className="mt-2 max-w-3xl whitespace-pre-wrap text-[14px] leading-relaxed text-ink-700">{product.description}</p>
        <p className="mt-3 text-[12px] text-ink-500">
          The name and description are shared with the Indian site and are changed in the Indian admin.{" "}
          <Link href={`/products/${product.slug}`} className="text-accent-700 hover:underline">
            See the page on techzoid.ae
          </Link>
          .
        </p>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[1.05rem]">Options and UAE prices</h2>
          <Link href={`/admin/prices?q=${encodeURIComponent(product.name)}`} className="text-[13px] font-medium text-accent-700 hover:underline">
            Set the prices &rarr;
          </Link>
        </div>
        <TableWrap>
          <Table className="min-w-[44rem]">
            <thead>
              <tr>
                <Th>Option</Th>
                <Th>SKU</Th>
                <Th>List (AED)</Th>
                <Th>Sale (AED)</Th>
                <Th>VAT</Th>
                <Th>Changed</Th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((variant) => (
                <Tr key={variant.id}>
                  <Td className="text-[13px]">
                    {variant.name}
                    {variant.termMonths ? <span className="block text-[11px] text-ink-500">{formatTerm(variant.termMonths)}</span> : null}
                  </Td>
                  <Td className="font-mono text-[12px]">{variant.sku}</Td>
                  {variant.uaePrice ? (
                    <>
                      <Td className="tabular-nums">{formatMoney(variant.uaePrice.listFils, "AED")}</Td>
                      <Td className="tabular-nums">{variant.uaePrice.saleFils ? formatMoney(variant.uaePrice.saleFils, "AED") : "—"}</Td>
                      <Td className="tabular-nums">{variant.uaePrice.vatPercent}%</Td>
                      <Td className="whitespace-nowrap text-[13px]">{formatDate(variant.uaePrice.updatedAt)}</Td>
                    </>
                  ) : (
                    <>
                      <Td className="text-[13px] text-ink-500">Price on request</Td>
                      <Td>—</Td>
                      <Td>—</Td>
                      <Td>—</Td>
                    </>
                  )}
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      </section>
    </div>
  );
}
