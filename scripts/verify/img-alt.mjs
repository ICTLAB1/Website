#!/usr/bin/env node
/**
 * Lists every <img> in the rendered HTML of every sitemap URL that has no alt attribute at all.
 * (alt="" is fine: that is how a decorative image is marked.) Exit code 1 if any are missing.
 *
 *   BASE=http://localhost:3000 node scripts/verify/img-alt.mjs
 *   BASE=https://techzoidtechnologies.com node scripts/verify/img-alt.mjs
 *
 * Reads the sitemap from BASE and rewrites its URLs onto BASE, so a local build can be checked
 * against the production sitemap's list of pages.
 */
const BASE = (process.env.BASE ?? "http://localhost:3000").replace(/\/$/, "");
const SITEMAP = process.env.SITEMAP ?? "https://techzoidtechnologies.com/sitemap.xml";

const xml = await (await fetch(SITEMAP)).text();
const paths = [...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/");

let images = 0;
let pages = 0;
const missing = [];
const failed = [];
let next = 0;

async function worker() {
  while (next < paths.length) {
    const path = paths[next++];
    try {
      const response = await fetch(BASE + path, { headers: { "user-agent": "alt-check" }, signal: AbortSignal.timeout(60_000) });
      if (!response.ok) {
        failed.push(`${path} -> ${response.status}`);
        continue;
      }
      const html = await response.text();
      pages += 1;
      for (const tag of html.match(/<img\b[^>]*>/gi) ?? []) {
        images += 1;
        if (!/\salt\s*=/i.test(tag)) missing.push(`${path}  ${tag.slice(0, 140)}`);
      }
    } catch (error) {
      failed.push(`${path} -> ${error.message}`);
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

console.log(`${pages} pages, ${images} <img> tags, ${missing.length} without an alt attribute, ${failed.length} pages not fetched`);
for (const line of missing) console.log("  MISSING " + line);
for (const line of failed) console.log("  FAILED  " + line);
process.exit(missing.length === 0 && failed.length === 0 ? 0 : 1);
