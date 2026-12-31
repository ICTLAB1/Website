import Link from "next/link";
import type { Metadata } from "next";

import { UaePostForm } from "@/components/admin/uae-post-form";
import { requireUaeStaff } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "New article" };

export default async function NewUaePostPage() {
  await requireUaeStaff();
  return (
    <div className="space-y-6">
      <header>
        <Link href="/admin/posts" className="text-[13px] text-accent-700 hover:underline">
          &larr; Blog
        </Link>
        <h1 className="mt-2 text-2xl">New article</h1>
      </header>
      <div className="max-w-3xl rounded-(--radius-lg) border border-line bg-white p-5">
        <UaePostForm />
      </div>
    </div>
  );
}
