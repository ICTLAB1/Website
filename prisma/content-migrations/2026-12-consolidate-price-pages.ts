import type { ContentMigration } from "./types";

/**
 * Stage B: one page per price search.
 *
 * The product page is the page meant to rank for "<product> price in India". Two kinds of
 * article were competing with it by carrying the same price table, so each gives the price
 * to the product page and keeps what only an article can do.
 *
 * - **The AutoCAD article** becomes a guide ("AutoCAD subscription explained: plans, renewals
 *   and how to save"). Its price table is replaced by one sentence and a link to the AutoCAD
 *   product page, anchored "AutoCAD price in India".
 * - **The "What is Microsoft 365?" article** loses the price rows of its plan table (the
 *   feature rows stay) and points to the three plan pages instead.
 * - **The Basic vs Standard vs Premium comparison** is the one article that keeps its table,
 *   because it wins the comparison search. Its plan names now link to the plan pages.
 * - **Hubs:** the Autodesk and Microsoft hubs, and the plan blocks on `/microsoft-365`, link
 *   to the product pages with "price" anchors.
 *
 * Idempotent in every part, and respectful of edits made in the admin panel: titles change
 * only while they are the exact old text, and each text edit looks for its own target first.
 * URLs never change. No price is written anywhere here: the pages show prices through the
 * catalogue's tokens.
 */

const AUTOCAD_POST = {
  slug: "autocad-subscription-price-in-india",
  fromTitle: "AutoCAD Price in India 2026 – Subscription & Licence Cost",
  title: "AutoCAD subscription explained: plans, renewals and how to save",
  excerpt:
    "How an AutoCAD subscription works in India: named-user plans, renewals, multi-year terms and ways to save, with a GST invoice. See the price page for current rates.",
  sentence:
    "For the current price of AutoCAD per user per year, excluding and including GST, see the [AutoCAD price in India](/products/autocad) page.",
};

const PLAN_PAGES = [
  { name: "Business Basic", href: "/products/microsoft-365-business-basic", anchor: "Microsoft 365 Business Basic price" },
  { name: "Business Standard", href: "/products/microsoft-365-business-standard", anchor: "Microsoft 365 Business Standard price" },
  { name: "Business Premium", href: "/products/microsoft-365-business-premium", anchor: "Microsoft 365 Business Premium price" },
];

const HAS_PRICE_TOKEN = /\{\{(price|gst|annual):/;

/** Splits a Markdown body into table blocks (runs of lines that start with "|") and everything else. */
function tableRuns(lines: string[]): Array<{ start: number; end: number }> {
  const runs: Array<{ start: number; end: number }> = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i]!.startsWith("|")) {
      let j = i;
      while (j < lines.length && lines[j]!.startsWith("|")) j += 1;
      runs.push({ start: i, end: j });
      i = j;
    } else {
      i += 1;
    }
  }
  return runs;
}

/** Replaces every table that carries a price token with one sentence. Returns null if there was none. */
export function replacePriceTables(body: string, sentence: string): string | null {
  const lines = body.split("\n");
  const runs = tableRuns(lines).filter((run) => HAS_PRICE_TOKEN.test(lines.slice(run.start, run.end).join("\n")));
  if (runs.length === 0) return null;
  // Back to front, so earlier indexes stay valid.
  for (const run of [...runs].reverse()) lines.splice(run.start, run.end - run.start, `**${sentence}**`);
  return lines.join("\n");
}

export const consolidatePricePages: ContentMigration = {
  id: "2026-12-consolidate-price-pages",
  describe: "give the AutoCAD and Microsoft 365 price tables to the product pages; keep the guides and the one comparison article",

  async apply(prisma) {
    const notes: string[] = [];

    // 1. The AutoCAD article -------------------------------------------------------
    const autocad = await prisma.blogPost.findUnique({
      where: { slug: AUTOCAD_POST.slug },
      select: { id: true, title: true, body: true },
    });
    if (autocad) {
      const data: { title?: string; excerpt?: string; body?: string; updatedAt?: Date } = {};
      if (autocad.title === AUTOCAD_POST.fromTitle) {
        data.title = AUTOCAD_POST.title;
        data.excerpt = AUTOCAD_POST.excerpt;
      }
      const body = replacePriceTables(autocad.body, AUTOCAD_POST.sentence);
      if (body) data.body = body;
      if (Object.keys(data).length > 0) {
        await prisma.blogPost.update({ where: { id: autocad.id }, data: { ...data, updatedAt: new Date() } });
        notes.push("AutoCAD article reframed as a guide");
      }
    } else {
      notes.push("AutoCAD article missing");
    }

    // 2. "What is Microsoft 365?": price rows out, plan pages in ------------------------
    const what = await prisma.blogPost.findUnique({
      where: { slug: "what-is-microsoft-365-plans-apps-price-india" },
      select: { id: true, body: true },
    });
    if (what) {
      const lines = what.body.split("\n");
      const kept = lines.filter((line) => !(line.startsWith("|") && HAS_PRICE_TOKEN.test(line)));
      let body = kept.join("\n");
      // The paragraph under the table talked about the prices that were just taken out.
      const links = PLAN_PAGES.map((plan) => `[${plan.anchor}](${plan.href})`).join(", ");
      const closing = `For what each plan costs per user, excluding and including GST, see the ${links} pages.`;
      body = body.replace(/^All three are sold here on an annual commitment[^\n]*$/m, closing);
      if (body !== what.body) {
        await prisma.blogPost.update({ where: { id: what.id }, data: { body, updatedAt: new Date() } });
        notes.push("What-is article: price rows replaced by links");
      }
    }

    // 3. The comparison keeps its table; plan names link to the plan pages ---------------
    const compare = await prisma.blogPost.findUnique({
      where: { slug: "microsoft-365-business-basic-vs-standard-vs-premium" },
      select: { id: true, body: true },
    });
    if (compare) {
      let body = compare.body;
      for (const plan of PLAN_PAGES) {
        const bare = `| ${plan.name} `;
        if (body.includes(`[${plan.name}](${plan.href})`)) continue;
        // Only the table's header cell: the first line that starts with a pipe and names all three plans.
        body = body.replace(/^\|\s*\|\s*Business Basic\s*\|\s*Business Standard\s*\|\s*Business Premium\s*\|\s*$/m, (header) =>
          header
            .replace("Business Basic", `[Business Basic](${PLAN_PAGES[0]!.href})`)
            .replace("Business Standard", `[Business Standard](${PLAN_PAGES[1]!.href})`)
            .replace("Business Premium", `[Business Premium](${PLAN_PAGES[2]!.href})`),
        );
        void bare;
        break;
      }
      if (body !== compare.body) {
        await prisma.blogPost.update({ where: { id: compare.id }, data: { body, updatedAt: new Date() } });
        notes.push("comparison: plan names link to the plan pages");
      }
    }

    // 4. Hubs: price anchors -------------------------------------------------------------
    const addBlock = async (slug: string, heading: string, data: unknown, order: number) => {
      const page = await prisma.page.findUnique({ where: { slug }, select: { id: true } });
      if (!page) return false;
      const sections = await prisma.pageSection.findMany({ where: { pageId: page.id }, select: { data: true } });
      if (sections.some((section) => (section.data as { heading?: string }).heading === heading)) return false;
      await prisma.pageSection.create({ data: { pageId: page.id, type: "LINK_LIST", displayOrder: order, visible: true, data: data as never } });
      return true;
    };
    const autodeskPrices = {
      heading: "Autodesk prices",
      description: "The product pages, each with its price per user by term, excluding and including GST.",
      layout: "cards",
      items: [
        { href: "/products/autocad", label: "AutoCAD price in India", description: "2D drafting and 3D design with the industry toolsets." },
        { href: "/products/autocad-lt", label: "AutoCAD LT price in India", description: "2D drafting and documentation." },
        { href: "/products/revit", label: "Revit price in India", description: "BIM modelling for architecture, structure and services." },
      ],
    };
    const microsoftPrices = {
      heading: "Microsoft 365 prices",
      description: "The plan pages, each with its price per user, excluding and including GST. Home plans are quoted on request.",
      layout: "cards",
      items: [
        { href: "/products/microsoft-365-business-basic", label: "Microsoft 365 Business Basic price", description: "Web and mobile Office, email, Teams and OneDrive." },
        { href: "/products/microsoft-365-business-standard", label: "Microsoft 365 Business Standard price", description: "Adds the installed desktop Office apps." },
        { href: "/products/microsoft-365-business-premium", label: "Microsoft 365 Business Premium price", description: "Adds security and device management." },
        { href: "/products/microsoft-365-personal", label: "Microsoft 365 Personal price", description: "A one-person home plan, quoted on request." },
        { href: "/products/microsoft-365-family", label: "Microsoft 365 Family price", description: "A household plan for up to six people, quoted on request." },
      ],
    };
    // After the opening paragraph at order 20 and the why-buy section at 25.
    if (await addBlock("autodesk", autodeskPrices.heading, autodeskPrices, 26)) notes.push("/autodesk: price links");
    if (await addBlock("microsoft", microsoftPrices.heading, microsoftPrices, 26)) notes.push("/microsoft: price links");

    // The plan blocks on /microsoft-365 already exist; give their links price anchors.
    const hub = await prisma.page.findUnique({ where: { slug: "microsoft-365" }, select: { id: true } });
    if (hub) {
      const relabel: Record<string, { from: string; to: string }> = {
        "/products/microsoft-365-personal": { from: "Microsoft 365 Personal", to: "Microsoft 365 Personal price" },
        "/products/microsoft-365-family": { from: "Microsoft 365 Family", to: "Microsoft 365 Family price" },
        "/products/microsoft-365-business-basic": { from: "Business Basic", to: "Microsoft 365 Business Basic price" },
        "/products/microsoft-365-business-standard": { from: "Business Standard", to: "Microsoft 365 Business Standard price" },
        "/products/microsoft-365-business-premium": { from: "Business Premium", to: "Microsoft 365 Business Premium price" },
      };
      const sections = await prisma.pageSection.findMany({ where: { pageId: hub.id, type: "LINK_LIST" }, select: { id: true, data: true } });
      let changed = 0;
      for (const section of sections) {
        const data = section.data as { items?: Array<{ href: string; label: string }> };
        if (!data.items) continue;
        let touched = false;
        const items = data.items.map((item) => {
          const rule = relabel[item.href];
          if (rule && item.label === rule.from) {
            touched = true;
            return { ...item, label: rule.to };
          }
          return item;
        });
        if (touched) {
          await prisma.pageSection.update({ where: { id: section.id }, data: { data: { ...(section.data as object), items } as never } });
          changed += 1;
        }
      }
      if (changed > 0) notes.push(`/microsoft-365: ${changed} link block(s) with price anchors`);
    }

    return notes.length > 0 ? notes.join("; ") : "nothing to do";
  },
};
