import Link from "next/link";
import type { Metadata } from "next";

import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { requireUaeStaff } from "@/lib/auth/guards";
import { listSharedPages } from "@/lib/queries/uae-admin";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Pages" };

export default async function UaePagesPage() {
  await requireUaeStaff();
  const pages = await listSharedPages();
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl">Pages</h1>
        <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-600">
          These pages are shared with the Indian site and are edited in the Indian admin. This list shows which of them techzoid.ae serves. Pages
          written only for techzoid.ae are not part of this version.
        </p>
      </header>
      {pages.length === 0 ? (
        <EmptyState title="No pages" description="Published pages appear here." />
      ) : (
        <TableWrap>
          <Table className="min-w-[36rem]">
            <thead>
              <tr>
                <Th>Page</Th>
                <Th>Address</Th>
                <Th>On techzoid.ae</Th>
                <Th>Changed</Th>
              </tr>
            </thead>
            <tbody>
              {pages.map((page) => (
                <Tr key={page.slug}>
                  <Td className="font-medium text-graphite-900">{page.title}</Td>
                  <Td className="font-mono text-[12px]">
                    {page.onUae ? (
                      <Link href={`/${page.slug}`} className="text-accent-700 hover:underline">
                        /{page.slug}
                      </Link>
                    ) : (
                      `/${page.slug}`
                    )}
                  </Td>
                  <Td className="text-[13px]">{page.onUae ? "Shown" : "Hidden (about India)"}</Td>
                  <Td className="whitespace-nowrap text-[13px]">{formatDate(page.updatedAt)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      )}
    </div>
  );
}
