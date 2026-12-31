"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { parseTags, readMinutesFor } from "@/lib/admin/uae-post";
import type { AdminActionState } from "@/lib/admin/types";
import { recordAudit } from "@/lib/audit";
import { requireUaeStaff } from "@/lib/auth/guards";
import { clientIp } from "@/lib/auth/request";
import { invalidate, tags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { isIndiaOnlyPath } from "@/lib/region";
import { slugify } from "@/lib/utils";

const schema = z.object({
  id: z.string().trim().max(60).optional(),
  title: z.string().trim().min(3, "Enter a title.").max(200),
  slug: z.string().trim().max(80),
  category: z.string().trim().min(2, "Enter a category.").max(80),
  excerpt: z.string().trim().min(10, "Write a short summary (at least 10 characters).").max(400),
  body: z.string().trim().min(20, "The article is too short.").max(60_000),
  tags: z.string().max(1000),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  publishedAt: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
});

/**
 * Creates or updates an article for techzoid.ae. It is stored in its own table and shown only on the UAE site.
 * Publishing with no date uses today; a future date keeps it hidden until then.
 */
export async function saveUaePost(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const staff = await requireUaeStaff();
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title") ?? "",
    slug: formData.get("slug") ?? "",
    category: formData.get("category") ?? "",
    excerpt: formData.get("excerpt") ?? "",
    body: formData.get("body") ?? "",
    tags: formData.get("tags") ?? "",
    status: formData.get("status") ?? "DRAFT",
    publishedAt: formData.get("publishedAt") ?? "",
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form." };
  const input = parsed.data;

  const slug = slugify(input.slug || input.title);
  if (slug.length < 3) return { status: "error", message: "The web address needs at least 3 letters or numbers." };
  if (isIndiaOnlyPath(`/blog/${slug}`)) {
    return { status: "error", message: "That web address mentions India, GST or GeM, which techzoid.ae hides. Use a different one." };
  }

  const existing = input.id ? await prisma.uaePost.findFirst({ where: { id: input.id, deletedAt: null } }) : null;
  if (input.id && !existing) return { status: "error", message: "That article no longer exists." };
  const clash = await prisma.uaePost.findFirst({ where: { slug, ...(existing ? { id: { not: existing.id } } : {}) }, select: { id: true } });
  if (clash) return { status: "error", message: "Another UAE article already uses that web address." };

  const publishedAt =
    input.status === "PUBLISHED"
      ? input.publishedAt
        ? new Date(`${input.publishedAt}T00:00:00.000Z`)
        : (existing?.publishedAt ?? new Date())
      : (existing?.publishedAt ?? null);

  const data = {
    slug,
    title: input.title,
    excerpt: input.excerpt,
    body: input.body,
    category: input.category,
    tags: parseTags(input.tags),
    status: input.status,
    readMinutes: readMinutesFor(input.body),
    publishedAt,
  };
  const saved = existing
    ? await prisma.uaePost.update({ where: { id: existing.id }, data })
    : await prisma.uaePost.create({ data: { ...data, authorId: staff.id } });

  await recordAudit({
    actorId: staff.id,
    action: existing ? "uae_admin.post_updated" : "uae_admin.post_created",
    entityType: "UaePost",
    entityId: saved.id,
    metadata: { slug, status: input.status },
    ip: await clientIp(),
  });
  invalidate(tags.posts, tags.post(slug), ...(existing && existing.slug !== slug ? [tags.post(existing.slug)] : []));
  revalidatePath("/admin/posts");
  if (!existing) redirect(`/admin/posts/${saved.id}`);
  revalidatePath(`/admin/posts/${saved.id}`);
  return { status: "success", message: input.status === "PUBLISHED" ? "Saved and published on techzoid.ae." : "Saved as a draft." };
}
