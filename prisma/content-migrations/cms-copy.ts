import type { PrismaClient } from "@prisma/client";

/**
 * Title, description and heading edits for pages that live in the page editor (Prompt 27).
 *
 * `lead` is one sentence put in front of the hero's existing sub-heading, once, so the page's first paragraph
 * names the search phrase without losing what it already said. Every field is optional; the edit is safe to run
 * twice: titles and descriptions are set to the same values, and the lead is added only while it is absent.
 * A page that does not exist is skipped, never created.
 */
export type CmsCopyEdit = { slug: string; title?: string; description?: string; headline?: string; lead?: string };

export async function applyCmsCopy(prisma: PrismaClient, edits: CmsCopyEdit[]): Promise<string> {
  let pages = 0;
  let heroes = 0;
  const missing: string[] = [];
  for (const edit of edits) {
    const page = await prisma.page.findUnique({ where: { slug: edit.slug }, select: { id: true, title: true, description: true } });
    if (!page) {
      missing.push(edit.slug);
      continue;
    }
    const data: { title?: string; description?: string } = {};
    if (edit.title && page.title !== edit.title) data.title = edit.title;
    if (edit.description && page.description !== edit.description) data.description = edit.description;
    if (Object.keys(data).length > 0) {
      await prisma.page.update({ where: { id: page.id }, data });
      pages += 1;
    }
    if (edit.headline || edit.lead) {
      const hero = await prisma.pageSection.findFirst({ where: { pageId: page.id, type: "HERO" }, orderBy: { displayOrder: "asc" } });
      const current = hero?.data as Record<string, unknown> | null | undefined;
      if (hero && current) {
        const next: Record<string, unknown> = { ...current };
        if (edit.headline) next.headline = edit.headline;
        if (edit.lead) {
          const sub = typeof current.subheadline === "string" ? current.subheadline : "";
          if (!sub.startsWith(edit.lead)) next.subheadline = sub ? `${edit.lead} ${sub}` : edit.lead;
        }
        if (JSON.stringify(next) !== JSON.stringify(current)) {
          await prisma.pageSection.update({ where: { id: hero.id }, data: { data: next as object } });
          heroes += 1;
        }
      }
    }
  }
  return `${pages} page title/description pair(s) and ${heroes} hero section(s) updated${missing.length ? `; not found: ${missing.join(", ")}` : ""}.`;
}
