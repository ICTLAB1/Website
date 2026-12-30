import Link from "next/link";
import type { Metadata } from "next";

import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { requireUaeStaff } from "@/lib/auth/guards";
import { listUaeCategories } from "@/lib/queries/uae-admin";

export const metadata: Metadata = { title: "Categories" };

export default async function UaeCategoriesPage() {
  await requireUaeStaff();
  const categories = await listUaeCategories();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl">Categories</h1>
        <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-600">
          The categories are shared with the Indian site and are changed in the Indian admin. This page shows how far each one is priced for the UAE.
        </p>
      </header>
      {categories.length === 0 ? (
        <EmptyState title="No categories" description="Categories appear here once the catalogue has them." />
      ) : (
        <TableWrap>
          <Table className="min-w-[40rem]">
            <thead>
              <tr>
                <Th>Category</Th>
                <Th>Products</Th>
                <Th>Options with a UAE price</Th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <Tr key={category.slug}>
                  <Td className="font-medium text-graphite-900">
                    <Link href={`/admin/products?category=${category.slug}`} className="text-accent-700 hover:underline">
                      {category.name}
                    </Link>
                    {category.parent ? <span className="block text-[11px] font-normal text-ink-500">in {category.parent}</span> : null}
                  </Td>
                  <Td className="tabular-nums">{category.products}</Td>
                  <Td className="tabular-nums text-[13px]">
                    {category.priced} of {category.total}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      )}
    </div>
  );
}
