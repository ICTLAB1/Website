import Link from "next/link";
import type { Metadata } from "next";

import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { requireUaeStaff } from "@/lib/auth/guards";
import { listUaePosts } from "@/lib/queries/uae-admin";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Blog" };

type PageProps = { searchParams: Promise<{ q?: string; status?: string }> };

export default async function UaePostsPage({ searchParams }: PageProps) {
  await requireUaeStaff();
  const params = await searchParams;
  const posts = await listUaePosts({ q: params.q, status: params.status });
  const tab = (value: string | undefined, label: string) => (
    <Link
      href={value ? `/admin/posts?status=${value}` : "/admin/posts"}
      className={cn("rounded-(--radius-md) px-3 py-2 text-[13px]", params.status === value || (!value && !params.status) ? "bg-graphite-900 font-medium text-white" : "text-ink-600 hover:bg-white")}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl">Blog</h1>
          <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-600">
            Articles written here appear on techzoid.ae only, beside the shared articles that are not about India. An article here wins over a shared one with the same web address.
          </p>
        </div>
        <Link href="/admin/posts/new" className="inline-flex h-11 items-center rounded-(--radius-md) bg-graphite-900 px-4 text-sm font-medium text-white hover:bg-graphite-800">
          New article
        </Link>
      </header>

      <form method="get" role="search" className="flex max-w-md gap-2">
        <label htmlFor="post-search" className="sr-only">
          Search articles
        </label>
        <input id="post-search" type="search" name="q" defaultValue={params.q ?? ""} placeholder="Title, address or category" className="h-11 flex-1 rounded-(--radius-md) border border-line-strong bg-white px-3 text-sm" />
        {params.status ? <input type="hidden" name="status" value={params.status} /> : null}
        <button type="submit" className="h-11 rounded-(--radius-md) bg-graphite-900 px-4 text-sm font-medium text-white hover:bg-graphite-800">
          Search
        </button>
      </form>

      <div className="flex gap-1">
        {tab(undefined, "All")}
        {tab("PUBLISHED", "Published")}
        {tab("DRAFT", "Drafts")}
      </div>

      {posts.length === 0 ? (
        <EmptyState title="No articles yet" description="Choose “New article” to write the first one for techzoid.ae." />
      ) : (
        <TableWrap>
          <Table className="min-w-[40rem]">
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>Category</Th>
                <Th>Published</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <Tr key={post.id}>
                  <Td className="font-medium text-graphite-900">
                    <Link href={`/admin/posts/${post.id}`} className="text-accent-700 hover:underline">
                      {post.title}
                    </Link>
                    <span className="block font-mono text-[11px] font-normal text-ink-500">/blog/{post.slug}</span>
                  </Td>
                  <Td className="text-[13px]">{post.category}</Td>
                  <Td className="whitespace-nowrap text-[13px]">{formatDate(post.publishedAt)}</Td>
                  <Td>
                    <StatusBadge status={post.status} />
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
