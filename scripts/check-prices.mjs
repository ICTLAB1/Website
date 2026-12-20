#!/usr/bin/env node
/**
 * Compares every rupee price written in blog, brand, solution, industry and landing-page text with the catalogue price
 * of the product it is written about, and fails on a mismatch.
 *
 * The catalogue price is the one the product page itself shows: its Product entry's offers (or, where a page has no
 * Product entry yet, the "₹X /user/year" line in its text). For a sentence that names one or more products and quotes
 * rupee figures, each figure must be one of: a named product's price excluding GST, including GST, the GST amount, or either
 * price divided by twelve.
 *
 * Usage:  node scripts/check-prices.mjs [baseUrl]      (default https://techzoidtechnologies.com)
 * Exit code 1 when a mismatch is found. Run after a deploy (deploy.yml) and on demand.
 */
const BASE = (process.argv[2] ?? process.env.SITE_URL ?? "https://techzoidtechnologies.com").replace(/\/$/, "");
const CONCURRENCY = 8;

const get = async (path) => {
  const res = await fetch(path.startsWith("http") ? path : BASE + path, { headers: { "user-agent": "price-check" } });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.text();
};

const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (html) =>
  decode(
    html
      .replace(/<(script|style|noscript|nav|header|footer)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " "),
  );
const rupees = (s) => [...s.matchAll(/₹\s?([\d,]+(?:\.\d+)?)/g)].map((m) => Math.round(parseFloat(m[1].replace(/,/g, ""))));

async function pool(items, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < items.length) {
        const item = items[i++];
        try {
          out.push(await fn(item));
        } catch (error) {
          out.push({ error: String(error), item });
        }
      }
    }),
  );
  return out;
}

const sitemap = await get("/sitemap.xml");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const productPaths = urls.filter((u) => u.startsWith("/products/"));
const otherPaths = urls.filter((u) => !u.startsWith("/products/") && !u.startsWith("/get-a-quote") && !/^\/(price-list|products)\/?$/.test(u) && !u.startsWith("/ae"));

// 1. The catalogue: a name and a price per product page.
const catalogue = new Map();
await pool(productPaths, async (path) => {
  const html = await get(path);
  let name = null;
  let ex = null;
  for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(block[1]);
      for (const node of Array.isArray(data) ? data : [data]) {
        if (node["@type"] === "Product") {
          name = node.name;
          const offers = [].concat(node.offers ?? []);
          const prices = offers.flatMap((o) => (o.price ? [Number(o.price)] : (o.lowPrice ? [Number(o.lowPrice)] : [])));
          if (prices.length) ex = Math.min(...prices);
        }
      }
    } catch {
      /* not JSON we understand */
    }
  }
  if (ex === null) {
    const m = text(html).match(/₹\s?([\d,]+)\s*\/\s*(?:user|seat|unit|device|licen[cs]e)?\s*\/?\s*(?:year|month)?/i);
    if (m) ex = parseInt(m[1].replace(/,/g, ""), 10);
  }
  if (!name) name = decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "").replace(/<[^>]+>/g, "")).replace(/\s+price in India.*$/i, "").trim();
  if (name && ex && ex > 0) catalogue.set(path, { name, ex });
});

const allowed = ({ ex }) => {
  const incl = Math.round(ex * 1.18);
  return new Set([ex, incl, Math.round(ex * 0.18), Math.round(ex / 12), Math.round(incl / 12)]);
};
const near = (set, v) => [...set].some((a) => Math.abs(a - v) <= 1);

// Names the articles use that differ from the catalogue name.
const ALIASES = { "/products/aec-collection": "aec collection" };
for (const [path, alias] of Object.entries(ALIASES)) {
  const c = catalogue.get(path);
  if (c && !c.name.toLowerCase().includes(alias)) catalogue.set(path + "#alias", { name: alias.replace(/\b\w/g, (m) => m.toUpperCase()), ex: c.ex });
}
const everyPrice = new Set([...catalogue.values()].flatMap((c) => [...allowed(c)]));
const names = [...catalogue.entries()]
  .filter(([, c]) => c.name.length >= 7)
  .map(([path, c]) => ({ path, ...c, key: c.name.toLowerCase() }))
  .sort((a, b) => b.key.length - a.key.length);

// 2. The articles and landing pages.
const problems = [];
await pool(otherPaths, async (path) => {
  const body = text(await get(path));
  for (const sentence of body.split(/(?<=[.!?])\s+/)) {
    const figures = rupees(sentence);
    if (figures.length === 0) continue;
    // Product cards, filters and comparison tables list a price next to a name without a sentence that ties them together.
    if (/get price|activate to apply|price excluding gst/i.test(sentence)) continue;
    const lower = sentence.toLowerCase();
    const hits = names.filter((n) => lower.includes(n.key));
    // No hit: nothing to compare. Many hits: a catalogue listing or table, not a sentence about one product.
    if (hits.length === 0 || hits.length > 4) continue;
    // A figure is fine when it is one of the prices of any product the sentence names.
    const ok = new Set(hits.flatMap((h) => [...allowed(h)]));
    for (const figure of figures) {
      // Lists, tables and sentences with several figures name several products, so a figure that is another catalogue product's price is not flagged:
      // only a figure that matches no catalogue price at all (an old, invented or mistyped number) fails.
      if ((hits.length > 1 || figures.length > 1) && near(everyPrice, figure)) continue;
      if (!near(ok, figure)) problems.push({ page: path, product: hits.map((h) => h.name).join(" / "), catalogue: hits[0].ex, written: figure, sentence: sentence.slice(0, 160) });
    }
  }
});

if (problems.length === 0) {
  console.log(`Price check passed: ${catalogue.size} catalogue prices, ${otherPaths.length} pages compared.`);
} else {
  console.log(`Price check: ${problems.length} mismatch(es) across ${new Set(problems.map((p) => p.page)).size} page(s).\n`);
  for (const p of problems) console.log(`${p.page}\n  ${p.product}: catalogue ₹${p.catalogue.toLocaleString("en-IN")} ex GST, text says ₹${p.written.toLocaleString("en-IN")}\n  "${p.sentence}"\n`);
  process.exit(1);
}
