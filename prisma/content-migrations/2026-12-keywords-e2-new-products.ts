import { SEO_POSTS } from "./seo-posts.generated";
import type { ContentMigration } from "./types";

/**
 * Prompt 27, part E2: three product pages the site did not have (Minitab, Wondershare Filmora and
 * Nitro PDF Pro) and one short article on Microsoft Copilot Pro.
 *
 * Each product is quote-only: one variant at price zero, which is how the catalogue says "price on request",
 * and an enquiry purchase mode so the page shows the quote button. No price, partner status or customer
 * claim is written. The product copy lives in `content/seo/product-*.json`; the facts in it come from each
 * publisher's own pages. Created only while missing, and never overwritten.
 */

type NewBrand = { slug: string; name: string; tagline: string; summary: string; description: string; accentColor: string; displayOrder: number };

const BRANDS: NewBrand[] = [
  {
    slug: "minitab",
    name: "Minitab",
    tagline: "Statistical software for quality and process improvement",
    summary: "Minitab Statistical Software for data analysis and charts, quoted per user on request.",
    description:
      "Minitab makes statistical software used for data analysis, quality work and process improvement.\n\nSend us the number of users and whether you want the desktop or the web edition, and we will return a written quotation with a GST invoice.",
    accentColor: "#0b6bcb",
    displayOrder: 520,
  },
  {
    slug: "wondershare",
    name: "Wondershare",
    tagline: "Filmora video editing",
    summary: "Wondershare Filmora, an AI-assisted video editor, quoted on request.",
    description:
      "Wondershare makes Filmora, a video editor for Windows, Mac, iOS, iPadOS and Android.\n\nTell us how many people will edit and whether you want a subscription or a one-time licence, and we will return a written quotation with a GST invoice.",
    accentColor: "#00b894",
    displayOrder: 530,
  },
  {
    slug: "nitro",
    name: "Nitro",
    tagline: "PDF editing and signing",
    summary: "Nitro PDF for editing, converting, securing and signing documents, quoted per user on request.",
    description:
      "Nitro makes PDF software for creating, editing, converting, securing and signing documents.\n\nTell us the number of users and which plan you want, and we will return a written quotation with a GST invoice.",
    accentColor: "#d6001c",
    displayOrder: 540,
  },
];

type NewProduct = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  shortDescription: string;
  description: string;
  features: string[];
  compatibility: string[];
  keywords: string[];
  licensingNotes: string;
  sku: string;
  variantName: string;
  licenceType: "SUBSCRIPTION_ANNUAL" | "PERPETUAL";
  termMonths: number | null;
  faqs: Array<{ question: string; answer: string }>;
};

const PRODUCTS: NewProduct[] = [
  {
    slug: "minitab",
    name: "Minitab Statistical Software",
    brand: "minitab",
    category: "analytics-bi",
    shortDescription: "Statistical software for data analysis, charts and quality improvement, quoted per user on request.",
    description:
      "Minitab Statistical Software is used to analyse data, find patterns and relationships between variables, and present the results as charts. Minitab offers a desktop edition and a web edition.\n\nTechZoid quotes Minitab on request, with a GST invoice. Tell us the number of users and the edition you want.",
    features: ["Statistical tests and Graph Builder", "Works with R and Python", "Desktop and web editions", "Quoted per user with a GST invoice"],
    compatibility: ["Minitab 22.6 Desktop: Windows 11, 64-bit x86 (ARM not supported)", "Minitab Web: Chrome, Edge or Safari"],
    keywords: ["Minitab", "Minitab software", "Minitab price India", "statistical software"],
    licensingNotes: "Single-user and multi-user subscriptions are described on Minitab's pages. The licence and term are confirmed on the quotation.",
    sku: "MINITAB-STAT-12M",
    variantName: "Minitab Statistical Software, quoted on request",
    licenceType: "SUBSCRIPTION_ANNUAL",
    termMonths: 12,
    faqs: [],
  },
  {
    slug: "wondershare-filmora",
    name: "Wondershare Filmora",
    brand: "wondershare",
    category: "single-creative-apps",
    shortDescription: "An AI-assisted video editor for Windows, Mac, iOS, iPadOS and Android, quoted on request.",
    description:
      "Wondershare Filmora is a video editor with timeline editing, a screen recorder, tracking, colour correction, captions and AI tools. Wondershare sells it as a subscription, as a one-time licence and as a plan for teams.\n\nTechZoid quotes Filmora on request, with a GST invoice. Tell us how many people will edit and which plan you want.",
    features: ["Timeline editing and screen recorder", "AI tools and automatic captions", "Subscription, one-time and team plans", "Quoted with a GST invoice"],
    compatibility: ["Windows, Mac, iOS, iPadOS and Android"],
    keywords: ["Filmora", "Wondershare Filmora", "Filmora price India", "video editing software"],
    licensingNotes: "Subscriptions cover new major versions. A one-time licence is tied to one device and covers updates inside its major version.",
    sku: "WSH-FILMORA-QUOTE",
    variantName: "Wondershare Filmora, quoted on request",
    licenceType: "SUBSCRIPTION_ANNUAL",
    termMonths: 12,
    faqs: [],
  },
  {
    slug: "nitro-pdf-pro",
    name: "Nitro PDF Pro",
    brand: "nitro",
    category: "document-workflow",
    shortDescription: "A PDF editor for creating, editing, converting, securing and signing documents, quoted per user on request.",
    description:
      "Nitro PDF covers creating, editing, converting, annotating, OCR, securing and signing PDFs. Nitro's current range lists Classic, Editor, Pro+ and Enterprise plans.\n\nTechZoid quotes Nitro PDF on request, with a GST invoice. Tell us the number of users and which plan you want.",
    features: ["Edit, convert, OCR and sign PDFs", "Windows, Mac and iOS", "Subscription plans and a three-year Windows licence", "Quoted with a GST invoice"],
    compatibility: ["Windows, Mac and iOS depending on the plan"],
    keywords: ["Nitro PDF", "Nitro PDF Pro", "Nitro PDF Pro price", "PDF editor"],
    licensingNotes: "Plans are described on Nitro's pricing page. The plan, user count and term are confirmed on the quotation.",
    sku: "NITRO-PDF-QUOTE",
    variantName: "Nitro PDF, quoted on request",
    licenceType: "SUBSCRIPTION_ANNUAL",
    termMonths: 12,
    faqs: [],
  },
];

const POST_SLUGS = ["microsoft-copilot-pro-subscription-india"];

export const keywordsE2NewProducts: ContentMigration = {
  id: "2026-12-keywords-e2-new-products",
  describe: "Minitab, Wondershare Filmora and Nitro PDF Pro product pages, and the Copilot Pro article",

  async apply(prisma) {
    const notes: string[] = [];

    for (const brand of BRANDS) {
      if (await prisma.brand.findUnique({ where: { slug: brand.slug }, select: { id: true } })) continue;
      await prisma.brand.create({
        data: { ...brand, logoText: brand.name, segment: "SOFTWARE_CLOUD", featured: false },
      });
      notes.push(`brand ${brand.slug}`);
    }

    for (const product of PRODUCTS) {
      if (await prisma.product.findUnique({ where: { slug: product.slug }, select: { id: true } })) continue;
      const [brand, category] = await Promise.all([
        prisma.brand.findUnique({ where: { slug: product.brand }, select: { id: true } }),
        prisma.category.findUnique({ where: { slug: product.category }, select: { id: true } }),
      ]);
      if (!brand || !category) {
        notes.push(`${product.slug} skipped (brand or category missing)`);
        continue;
      }
      await prisma.product.create({
        data: {
          slug: product.slug,
          name: product.name,
          shortDescription: product.shortDescription,
          description: product.description,
          brandId: brand.id,
          categoryId: category.id,
          status: "ACTIVE",
          availability: "ON_REQUEST",
          purchaseMode: "ENQUIRY",
          features: product.features,
          compatibility: product.compatibility,
          keywords: product.keywords,
          licensingNotes: product.licensingNotes,
          searchText: [product.name, product.shortDescription, ...product.keywords].join(" ").toLowerCase(),
          variants: {
            create: [
              {
                sku: product.sku,
                name: product.variantName,
                licenceType: product.licenceType,
                audience: "COMMERCIAL",
                termMonths: product.termMonths,
                seats: 1,
                isDefault: true,
                currency: "INR",
                listPriceMinor: 0,
                gstRatePercent: 18,
              },
            ],
          },
        },
      });
      notes.push(`product ${product.slug}`);
    }

    const now = new Date();
    for (const post of SEO_POSTS.filter((entry) => POST_SLUGS.includes(entry.slug))) {
      if (!(await prisma.blogPost.findUnique({ where: { slug: post.slug }, select: { id: true } }))) {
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
            publishedAt: now,
          },
        });
        notes.push(`/blog/${post.slug}`);
      }
      const topic = `blog:${post.slug}`;
      if ((await prisma.faq.count({ where: { topic } })) === 0) {
        await prisma.faq.createMany({ data: post.faqs.map((faq, index) => ({ ...faq, topic, displayOrder: (index + 1) * 10 })) });
      }
    }

    return notes.join("; ") || "nothing to add";
  },
};
