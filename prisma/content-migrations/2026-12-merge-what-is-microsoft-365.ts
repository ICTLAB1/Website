import type { ContentMigration } from "./types";
import { MERGED_FAQS, MERGED_SECTIONS } from "./merge-what-is-microsoft-365.data";

/**
 * One "What is Microsoft 365?" article, not two.
 *
 * `/blog/what-is-microsoft-365` was published beside the older
 * `/blog/what-is-microsoft-365-plans-apps-price-india`, and Google was already
 * ranking the older URL, so the two competed for the same searches and the older
 * one was the one to keep. This moves the best of the newer article into the older
 * one, keeps its URL, retitles it, retires the newer post and points every
 * internal link at the older address. `next.config.ts` 301s the retired URL.
 *
 * What moves: the home plans (Personal and Family), the enterprise plans, the
 * home / business / enterprise table and the Office 2024 comparison go in before
 * "How licensing works", the M365 / MS 365 naming and an "Updated December 2026"
 * line go at the top, and four FAQs the older article lacked are added. Everything
 * the older article already says stays as it is.
 *
 * Idempotent in every part, and careful with edits made in the admin panel: the
 * older post is rewritten only while it has not been merged yet, and link rewrites
 * touch only the exact retired path. No product, price or order is read or written.
 */
const OLD = "what-is-microsoft-365-plans-apps-price-india";
const NEW = "what-is-microsoft-365";

const TITLE = "What Is Microsoft 365? Plans, Apps & Price in India";
const EXCERPT =
  "What is Microsoft 365 (M365, MS 365)? Home, Business and enterprise plans, apps, Office 2024 vs subscription, GST and price in India, explained plainly.";
const UPDATED = "*Updated December 2026*";
const NAMING =
  "Microsoft 365 is also written M365 or MS 365; all three names mean the same subscription.";
const ANCHOR = "## How licensing works";

// The retired path, not followed by another word character or hyphen, so the older
// slug (which starts with the same words) is never rewritten into itself.
const RETIRED_LINK = /\/blog\/what-is-microsoft-365(?![-\w])/g;
const CURRENT = `/blog/${OLD}`;

export const mergeWhatIsMicrosoft365: ContentMigration = {
  id: "2026-12-merge-what-is-microsoft-365",
  describe: "merge the newer 'What is Microsoft 365?' article into the older one, retire it, and repoint every link",

  async apply(prisma) {
    const notes: string[] = [];

    // 1. The older post takes the best of the newer one -----------------------------
    const oldPost = await prisma.blogPost.findUnique({ where: { slug: OLD }, select: { id: true, body: true, tags: true } });
    if (!oldPost) {
      notes.push(`/blog/${OLD} not found`);
    } else if (!oldPost.body.includes(MERGED_SECTIONS[0]!.split("\n")[0]!)) {
      const at = oldPost.body.indexOf(ANCHOR);
      const insert = `${MERGED_SECTIONS.join("\n\n")}\n\n`;
      let body = at === -1 ? `${oldPost.body.trimEnd()}\n\n${MERGED_SECTIONS.join("\n\n")}\n` : `${oldPost.body.slice(0, at)}${insert}${oldPost.body.slice(at)}`;
      // The naming sentence and the date, at the very top.
      const firstBreak = body.indexOf("\n\n");
      body = `${UPDATED}\n\n${body.slice(0, firstBreak)} ${NAMING}${body.slice(firstBreak)}`;
      const tags = [...new Set([...oldPost.tags, "M365", "MS 365", "what is Microsoft 365", "Microsoft 365 Personal", "Microsoft 365 Family", "Office 2024"])];
      await prisma.blogPost.update({
        where: { id: oldPost.id },
        data: { title: TITLE, excerpt: EXCERPT, body, tags, updatedAt: new Date() },
      });
      notes.push("older article merged and retitled");
    }

    // 2. Four FAQs the older article lacked ------------------------------------------
    const topic = `blog:${OLD}`;
    const have = new Set((await prisma.faq.findMany({ where: { topic }, select: { question: true } })).map((row) => row.question));
    const last = await prisma.faq.findFirst({ where: { topic }, orderBy: { displayOrder: "desc" }, select: { displayOrder: true } });
    let order = last?.displayOrder ?? 0;
    let added = 0;
    for (const faq of MERGED_FAQS) {
      if (have.has(faq.question)) continue;
      order += 10;
      await prisma.faq.create({ data: { question: faq.question, answer: faq.answer, topic, displayOrder: order } });
      added += 1;
    }
    if (added > 0) notes.push(`${added} FAQs added`);

    // 3. Retire the newer post and its FAQs ------------------------------------------
    const retired = await prisma.blogPost.findUnique({ where: { slug: NEW }, select: { id: true, deletedAt: true } });
    if (retired && !retired.deletedAt) {
      await prisma.blogPost.update({ where: { id: retired.id }, data: { deletedAt: new Date() } });
      notes.push(`/blog/${NEW} retired`);
    }
    const gone = await prisma.faq.deleteMany({ where: { topic: `blog:${NEW}` } });
    if (gone.count > 0) notes.push(`${gone.count} FAQs of the retired post removed`);

    // 4. Every stored link to the retired path ----------------------------------------
    let links = 0;
    const posts = await prisma.blogPost.findMany({ where: { body: { contains: "/blog/what-is-microsoft-365" }, deletedAt: null }, select: { id: true, body: true } });
    for (const post of posts) {
      const next = post.body.replace(RETIRED_LINK, CURRENT);
      if (next !== post.body) {
        await prisma.blogPost.update({ where: { id: post.id }, data: { body: next } });
        links += 1;
      }
    }
    const sections = await prisma.pageSection.findMany({ select: { id: true, data: true } });
    for (const section of sections) {
      const text = JSON.stringify(section.data);
      if (!RETIRED_LINK.test(text)) continue;
      RETIRED_LINK.lastIndex = 0;
      await prisma.pageSection.update({ where: { id: section.id }, data: { data: JSON.parse(text.replace(RETIRED_LINK, CURRENT)) } });
      links += 1;
    }
    RETIRED_LINK.lastIndex = 0;
    const faqs = await prisma.faq.findMany({ where: { answer: { contains: "/blog/what-is-microsoft-365" } }, select: { id: true, answer: true } });
    for (const faq of faqs) {
      const next = faq.answer.replace(RETIRED_LINK, CURRENT);
      if (next !== faq.answer) {
        await prisma.faq.update({ where: { id: faq.id }, data: { answer: next } });
        links += 1;
      }
    }
    const navs = await prisma.navigationItem.updateMany({ where: { href: `/blog/${NEW}` }, data: { href: CURRENT } });
    links += navs.count;
    if (links > 0) notes.push(`${links} stored link(s) repointed`);

    return notes.length > 0 ? notes.join("; ") : "nothing to do";
  },
};
