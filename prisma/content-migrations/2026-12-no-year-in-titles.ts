import type { ContentMigration } from "./types";

/**
 * Article titles that carried the year ("... in India (2026)", "Which Should You Buy in 2026?"). A year in a title goes out of
 * date at the turn of the year and makes a still-correct page look old, so it is taken out of every article title (the heading
 * on the page and the title in the search result both come from it). Version years such as "Office 2024" or "Windows Server
 * 2025" are product names and stay: only the year 2026 is removed, and only where it stands as a date.
 */
export const stripYear = (title: string) =>
  title
    .replace(/\s*\(2026\)/g, "")
    .replace(/\(2026 (Checklist|Guide)\)/g, "($1)")
    .replace(/\s+in 2026(?=[?:.,]|$)/g, "")
    .replace(/\s+2026(?=\s+[–-]|:|$)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

export const noYearInTitles: ContentMigration = {
  id: "2026-12-no-year-in-titles",
  describe: "takes the year 2026 out of article titles and summaries",

  async apply(prisma) {
    const posts = await prisma.blogPost.findMany({
      where: { OR: [{ title: { contains: "2026" } }, { excerpt: { contains: "2026" } }] },
      select: { id: true, title: true, excerpt: true },
    });
    let changed = 0;
    for (const post of posts) {
      const title = stripYear(post.title);
      const excerpt = stripYear(post.excerpt);
      if (title === post.title && excerpt === post.excerpt) continue;
      await prisma.blogPost.update({ where: { id: post.id }, data: { title, excerpt } });
      changed += 1;
    }
    return `${changed} article title(s) without the year`;
  },
};
