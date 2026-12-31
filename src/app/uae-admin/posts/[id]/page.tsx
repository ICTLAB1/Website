import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { UaePostForm } from "@/components/admin/uae-post-form";
import { StatusBadge } from "@/components/ui/badge";
import { requireUaeStaff } from "@/lib/auth/guards";
import { getUaePost } from "@/lib/queries/uae-admin";

export const metadata: Metadata = { title: "Article" };

type PageProps = { params: Promise<{ id: string }> };

export default async function UaePostPage({ params }: PageProps) {
  await requireUaeStaff();
  const { id } = await params;
  const post = await getUaePost(id);
  if (!post) notFound();
  return (
    <div className="space-y-6">
      <header>
        <Link href="/admin/posts" className="text-[13px] text-accent-700 hover:underline">
          &larr; Blog
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl">{post.title}</h1>
          <StatusBadge status={post.status} />
        </div>
        <p className="mt-1.5 text-[13px] text-ink-500">
          {post.status === "PUBLISHED" ? (
            <>
              Live at{" "}
              <Link href={`/blog/${post.slug}`} className="text-accent-700 hover:underline">
                /blog/{post.slug}
              </Link>{" "}
              once its publish date has arrived.
            </>
          ) : (
            "A draft: it is not shown on techzoid.ae."
          )}
        </p>
      </header>
      <div className="max-w-3xl rounded-(--radius-lg) border border-line bg-white p-5">
        <UaePostForm post={post} />
      </div>
    </div>
  );
}
