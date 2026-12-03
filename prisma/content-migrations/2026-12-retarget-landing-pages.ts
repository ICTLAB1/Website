import type { ContentMigration } from "./types";
import { GUIDE_SNIPPETS } from "./guide-snippets.generated";
import { SEO_POSTS } from "./seo-posts.generated";

/**
 * Four Adobe landing pages and the Microsoft 365 hub, retargeted at the plain
 * product name, plus one new article and one new menu link.
 *
 * ## What this changes
 *
 * - **Adobe Illustrator, Acrobat Pro, Creative Cloud and After Effects pages** are
 *   retitled and re-headlined for "<product> software" searches. "Price in India"
 *   stays in the description and the page copy; the URLs do not change. Each
 *   page gets a "What is <product>?" section and a "Key features" list straight
 *   after its opening paragraph. For Illustrator, Acrobat Pro and Creative Cloud
 *   the words are the product guide's own (`content/seo`), so the landing page
 *   and the product page cannot say different things. After Effects has no guide,
 *   so its section is written from the catalogue's own sentence.
 * - **The Microsoft 365 hub** gets a "For home" / "For business" split with links to
 *   every plan page, because home searches ("microsoft 365 personal") and business
 *   searches arrive at the same hub.
 * - **`/blog/what-is-microsoft-365-plans-apps-price-india`** is published (it is written in
 *   `content/seo/blog-what-is-microsoft-365.json`).
 * - **`/architecture-software`** is linked from the Products menu and the Software
 *   footer column, once, like the other buying guides.
 *
 * ## Safety
 *
 * Idempotent in every part, and respectful of edits made in the admin panel: a
 * title, description or headline is changed only while it is still the exact
 * text this replaces, and a section is added only while its heading is absent.
 * No product, price or order is read or written.
 */

type Landing = {
  slug: string;
  fromTitle: string;
  title: string;
  description: string;
  fromHeadline: string;
  headline: string;
  subheadlinePrefix: string;
  /** The product guide the "What is" text comes from, where there is one. */
  guide?: string;
  name: string;
  /** Used only where there is no guide. */
  whatIs?: string;
  features?: string[];
};

const LANDINGS: Landing[] = [
  {
    slug: "adobe-illustrator",
    fromTitle: "Adobe Illustrator Price in India — For Teams",
    title: "Adobe Illustrator Software for Teams in India",
    description:
      "Adobe Illustrator software for teams in India: vector design for logos, packaging and print, licensed per named user, with reassignable seats and a GST invoice.",
    fromHeadline: "Adobe Illustrator for teams",
    headline: "Adobe Illustrator Software for Teams",
    subheadlinePrefix: "Buy Illustrator for your team in India, with a GST invoice. ",
    guide: "adobe-illustrator-teams",
    name: "Adobe Illustrator",
  },
  {
    slug: "adobe-acrobat-pro",
    fromTitle: "Adobe Acrobat Pro — Pricing & Licensing for Teams",
    title: "Adobe Acrobat Pro – Team Licences in India",
    description:
      "Adobe Acrobat Pro for teams in India: redaction, document comparison, forms and e-signature, licensed per named user with reassignable seats and a GST invoice.",
    fromHeadline: "Adobe Acrobat Pro for teams",
    headline: "Adobe Acrobat Pro Software for Teams",
    subheadlinePrefix: "Buy Acrobat Pro for your team in India, with a GST invoice. ",
    guide: "adobe-acrobat-pro-teams",
    name: "Adobe Acrobat Pro",
  },
  {
    slug: "adobe-creative-cloud",
    fromTitle: "Adobe Creative Cloud Price in India — Teams",
    title: "Adobe Creative Cloud Software for Teams in India",
    description:
      "Adobe Creative Cloud software for teams in India: the full Adobe application set per named user, reassignable seats, one renewal date and a GST invoice.",
    fromHeadline: "Adobe Creative Cloud for Teams",
    headline: "Adobe Creative Cloud Software for Teams",
    subheadlinePrefix: "Buy Creative Cloud for your team in India, with a GST invoice. ",
    guide: "adobe-creative-cloud-all-apps-teams",
    name: "Adobe Creative Cloud",
  },
  {
    slug: "adobe-after-effects",
    fromTitle: "Adobe After Effects Price in India — Teams",
    title: "Adobe After Effects Software for Teams in India",
    description:
      "Adobe After Effects software for teams in India: motion graphics and visual effects for film, web and social work, licensed per named user. Ask for a quotation.",
    fromHeadline: "Adobe After Effects for teams",
    headline: "Adobe After Effects Software for Teams",
    subheadlinePrefix: "Buy After Effects for your team in India, with a GST invoice. ",
    name: "Adobe After Effects",
    whatIs:
      "After Effects is Adobe's motion graphics and visual effects application, used for film, television, web and social work. It is usually bought alongside Premiere Pro, which edits the footage that After Effects then animates and composites.\n\nOn a Teams licence each seat belongs to the organisation and is assigned to a named user, so it can be reassigned when the person changes role.",
    features: [
      "Motion graphics and animated titles",
      "Visual effects and compositing",
      "Works alongside Premiere Pro in the same Creative Cloud subscription",
      "Named-user Teams licence, reassignable between people",
      "GST invoice on every order",
    ],
  },
];

const HOME_LINKS = {
  heading: "Microsoft 365 for home",
  description:
    "Home plans are for personal and family use, not for organisations. They are quoted on request.",
  layout: "cards" as const,
  items: [
    {
      href: "/products/microsoft-365-personal",
      label: "Microsoft 365 Personal",
      description: "For one person at home: the Office apps and cloud storage.",
    },
    {
      href: "/products/microsoft-365-family",
      label: "Microsoft 365 Family",
      description: "For a household of up to six people, each with their own storage.",
    },
    {
      href: "/blog/what-is-microsoft-365-plans-apps-price-india",
      label: "What is Microsoft 365?",
      description: "A plain-language guide to the home, business and enterprise plans.",
    },
  ],
};

const BUSINESS_LINKS = {
  heading: "Microsoft 365 for business",
  description: "Business and enterprise plans are managed by an administrator and licensed per named user.",
  layout: "cards" as const,
  items: [
    { href: "/products/microsoft-365-business-basic", label: "Business Basic", description: "Web and mobile Office, business email, Teams, OneDrive and SharePoint." },
    { href: "/products/microsoft-365-business-standard", label: "Business Standard", description: "Adds the installed desktop Office apps." },
    { href: "/products/microsoft-365-business-premium", label: "Business Premium", description: "Adds security and device management." },
    { href: "/products/microsoft-365-e3", label: "Microsoft 365 E3", description: "Enterprise plan with no seat cap." },
    { href: "/products/microsoft-365-e5", label: "Microsoft 365 E5", description: "Enterprise plan with the full security and compliance set." },
  ],
};

const MENU_LINK = { label: "Architecture software", href: "/architecture-software" };

type PageRow = { id: string; title: string; description: string };

export const retargetLandingPages: ContentMigration = {
  id: "2026-12-retarget-landing-pages",
  describe:
    "retarget four Adobe landing pages at the plain product name, split the Microsoft 365 hub into home and business, publish the 'What is Microsoft 365' article, link the architecture software guide",

  async apply(prisma) {
    const notes: string[] = [];

    // 1. The Adobe landing pages ----------------------------------------------
    for (const landing of LANDINGS) {
      const page = (await prisma.page.findUnique({
        where: { slug: landing.slug },
        select: { id: true, title: true, description: true },
      })) as PageRow | null;
      if (!page) {
        notes.push(`/${landing.slug} missing`);
        continue;
      }
      const data: { title?: string; description?: string } = {};
      if (page.title === landing.fromTitle) data.title = landing.title;
      // The old description is replaced only together with the old title: a page
      // somebody has retitled by hand keeps its own description too.
      if (page.title === landing.fromTitle) data.description = landing.description;
      if (Object.keys(data).length > 0) {
        await prisma.page.update({ where: { id: page.id }, data });
        notes.push(`/${landing.slug} retitled`);
      }

      const sections = await prisma.pageSection.findMany({
        where: { pageId: page.id },
        orderBy: { displayOrder: "asc" },
        select: { id: true, type: true, displayOrder: true, data: true },
      });

      const hero = sections.find((section) => section.type === "HERO");
      if (hero) {
        const heroData = hero.data as { headline?: string; subheadline?: string };
        if (heroData.headline === landing.fromHeadline) {
          await prisma.pageSection.update({
            where: { id: hero.id },
            data: {
              data: {
                ...(hero.data as object),
                headline: landing.headline,
                subheadline: `${landing.subheadlinePrefix}${heroData.subheadline ?? ""}`.trim(),
              },
            },
          });
          notes.push(`/${landing.slug} headline`);
        }
      }

      const heading = `What is ${landing.name}?`;
      const has = sections.some((section) => (section.data as { heading?: string }).heading === heading);
      if (!has) {
        const guide = landing.guide ? GUIDE_SNIPPETS[landing.guide] : undefined;
        const whatIs = guide?.whatIs ?? landing.whatIs;
        const features = guide?.features ?? landing.features;
        if (whatIs && features && features.length > 0) {
          // Straight after the opening paragraph, which sits at order 20.
          const opening = sections.find((section) => section.type === "RICH_TEXT");
          const after = opening?.displayOrder ?? 20;
          await prisma.pageSection.create({
            data: { pageId: page.id, type: "RICH_TEXT", displayOrder: after + 1, visible: true, data: { heading, markdown: whatIs } as never },
          });
          await prisma.pageSection.create({
            data: { pageId: page.id, type: "BULLETS", displayOrder: after + 2, visible: true, data: { heading: "Key features", items: features } as never },
          });
          notes.push(`/${landing.slug}: what-is and key features added`);
        }
      }
    }

    // 2. The Microsoft 365 hub ---------------------------------------------------
    const hub = await prisma.page.findUnique({ where: { slug: "microsoft-365" }, select: { id: true } });
    if (hub) {
      const sections = await prisma.pageSection.findMany({
        where: { pageId: hub.id },
        select: { data: true },
      });
      const headings = new Set(sections.map((section) => (section.data as { heading?: string }).heading));
      if (!headings.has(HOME_LINKS.heading)) {
        await prisma.pageSection.create({
          data: { pageId: hub.id, type: "LINK_LIST", displayOrder: 15, visible: true, data: HOME_LINKS as never },
        });
        notes.push("/microsoft-365: home plans block");
      }
      if (!headings.has(BUSINESS_LINKS.heading)) {
        await prisma.pageSection.create({
          data: { pageId: hub.id, type: "LINK_LIST", displayOrder: 16, visible: true, data: BUSINESS_LINKS as never },
        });
        notes.push("/microsoft-365: business plans block");
      }
    } else {
      notes.push("/microsoft-365 missing");
    }

    // 3. The new article -----------------------------------------------------------
    const post = SEO_POSTS.find((entry) => entry.slug === "what-is-microsoft-365");
    if (post) {
      const exists = await prisma.blogPost.findUnique({ where: { slug: post.slug }, select: { id: true } });
      if (!exists) {
        await prisma.blogPost.create({
          data: {
            slug: post.slug,
            title: post.title,
            excerpt: post.excerpt,
            body: post.body,
            category: post.category,
            tags: post.tags,
            readMinutes: post.readMinutes,
            status: "PUBLISHED",
            publishedAt: new Date(),
          },
        });
        const topic = `blog:${post.slug}`;
        if ((await prisma.faq.count({ where: { topic } })) === 0) {
          await prisma.faq.createMany({
            data: post.faqs.map((faq, index) => ({ ...faq, topic, displayOrder: (index + 1) * 10 })),
          });
        }
        notes.push(`/blog/${post.slug} published`);
      }
    }

    // 4. Menu and footer link --------------------------------------------------
    const addLink = async (menu: "HEADER" | "FOOTER", column: string) => {
      if (await prisma.navigationItem.findFirst({ where: { menu, href: MENU_LINK.href }, select: { id: true } })) return false;
      const parent = await prisma.navigationItem.findFirst({
        where: { menu, parentId: null, label: column },
        select: { id: true },
      });
      if (!parent) return false;
      // Straight after the CAD and BIM guides where they are listed, otherwise last.
      const anchor = await prisma.navigationItem.findFirst({
        where: { parentId: parent.id, href: "/bim-software" },
        select: { displayOrder: true },
      });
      let order: number;
      if (anchor) {
        order = anchor.displayOrder + 1;
        await prisma.navigationItem.updateMany({
          where: { parentId: parent.id, displayOrder: { gte: order } },
          data: { displayOrder: { increment: 1 } },
        });
      } else {
        const last = await prisma.navigationItem.findFirst({
          where: { parentId: parent.id },
          orderBy: { displayOrder: "desc" },
          select: { displayOrder: true },
        });
        order = (last?.displayOrder ?? 0) + 1;
      }
      await prisma.navigationItem.create({
        data: { menu, parentId: parent.id, label: MENU_LINK.label, href: MENU_LINK.href, displayOrder: order, visible: true },
      });
      return true;
    };
    let linked = 0;
    if (await addLink("HEADER", "Products")) linked += 1;
    if (await addLink("FOOTER", "Software")) linked += 1;
    if (linked > 0) notes.push(`${linked} menu link(s) added`);

    return notes.length > 0 ? notes.join("; ") : "nothing to do";
  },
};
