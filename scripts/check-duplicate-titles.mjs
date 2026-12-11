#!/usr/bin/env node
/**
 * Fetches every URL in a site's sitemap and fails if two indexable pages share a <title>, if a title is over 60
 * characters or a description is outside 120-160,
 * if a sitemap URL redirects, or if a page's canonical points at a different page.
 *
 *   node scripts/check-duplicate-titles.mjs https://techzoidtechnologies.com
 *
 * Run it against a deployed site (or a local `next start`) after a release.
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, base));

const titles = new Map();
const problems = [];
let next = 0;

async function worker() {
  while (next < urls.length) {
    const url = urls[next++];
    const res = await fetch(url, { redirect: "manual" });
    if (res.status >= 300 && res.status < 400) {
      problems.push(`${url} is in the sitemap but redirects (${res.status})`);
      continue;
    }
    const html = await res.text();
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) continue;
    const title = decode(/<title>([^<]*)<\/title>/i.exec(html)?.[1] ?? "").trim();
    const canonical = /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i.exec(html)?.[1];
    if (canonical && new URL(canonical, base).pathname.replace(/\/$/, "") !== new URL(url).pathname.replace(/\/$/, "")) {
      problems.push(`${url} has a canonical pointing at ${canonical}`);
    }
    const description = decode(/<meta name="description" content="([^"]*)"/i.exec(html)?.[1] ?? "").trim();
    if (title.length > 60) problems.push(`${url} has a title of ${title.length} characters (limit 60)`);
    if (description.length < 120 || description.length > 160) problems.push(`${url} has a description of ${description.length} characters (should be 120-160)`);
    const list = titles.get(title) ?? [];
    list.push(url);
    titles.set(title, list);
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

for (const [title, list] of titles) if (list.length > 1) problems.push(`"${title}" is the title of ${list.join(" and ")}`);

console.log(`${urls.length} pages checked.`);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("No shared titles, no redirected sitemap URLs, no canonicals pointing elsewhere.");
