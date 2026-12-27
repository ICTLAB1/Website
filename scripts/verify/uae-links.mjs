import http from "node:http";
import https from "node:https";

/**
 * The UAE site (techzoid.ae) may only link to pages that exist on it.
 *
 * Reads the UAE sitemap from a running server, fetches every page in it as the UAE host, and checks that every
 * internal link on every page goes to a path that is in that same sitemap, or to one of the few utility pages
 * that are left out of every sitemap on purpose (the enquiry and requirement forms, search, sign-in and order tracking), or to a
 * real page that answers 200 and is marked noindex (a thin product page, for instance, which is kept out of the
 * sitemap but is still a page a visitor can read). A link to a redirect, a 404 or any other answer fails.
 * Fails, listing each bad link and the pages that carry it, if any link goes anywhere else.
 *
 *   BASE=http://localhost:3000 node scripts/verify/uae-links.mjs
 *   BASE=https://techzoid.ae STRICT_MISSING=1 STRICT_PAGES=1 node scripts/verify/uae-links.mjs   (the live site)
 *
 * Against a database that holds only part of the content (CI), a link to a page that is absent from it answers
 * 404 on both hosts and is not counted. STRICT_MISSING=1 counts it: that is the mode for the live site, where
 * the content is whole, and where a post the UAE site hides by its title is found.
 *
 * Runs against a production build (`npm run build && npm run start`) or the container in CI.
 */

const BASE = new URL(process.env.BASE ?? "http://localhost:3000");
const HOST = process.env.UAE_HOST ?? "techzoid.ae";
const UTILITY = new Set(["/enquiry", "/search", "/login", "/track-order", "/requirement"]);

function get(path, host = HOST) {
  return new Promise((resolve, reject) => {
    const secure = BASE.protocol === "https:";
    const req = (secure ? https : http).request(
      {
        host: BASE.hostname,
        port: BASE.port || (secure ? 443 : 80),
        path,
        method: "GET",
        headers: { host, "user-agent": "uae-links-check" },
        ...(secure ? { servername: host } : {}),
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
      },
    );
    req.setTimeout(60_000, () => req.destroy(new Error(`timeout: ${path}`)));
    req.on("error", reject);
    req.end();
  });
}

const normalise = (path) => (path.replace(/\/+$/, "") || "/");

const sitemap = await get("/sitemap.xml");
if (sitemap.status !== 200) {
  console.error(`The UAE sitemap answered ${sitemap.status}`);
  process.exit(1);
}
const pages = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => normalise(new URL(m[1]).pathname));
const known = new Set(pages);
console.log(`UAE sitemap: ${known.size} pages`);

const bad = new Map(); // path -> pages that carry it
let next = 0;
let fetched = 0;
let failed = 0;

async function worker() {
  while (next < pages.length) {
    const page = pages[next++];
    let res;
    try {
      res = await get(page);
    } catch (error) {
      failed += 1;
      console.error(`could not fetch ${page}: ${error.message}`);
      continue;
    }
    if (res.status !== 200) {
      failed += 1;
      console.error(`${page} answered ${res.status}`);
      continue;
    }
    fetched += 1;
    for (const match of res.body.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
      const href = match[1].replace(/&amp;/g, "&");
      if (!href.startsWith("/") || href.startsWith("//")) continue; // external, mailto:, tel:, #anchor
      const path = normalise(href.split(/[?#]/)[0]);
      if (path.startsWith("/_next/") || path.startsWith("/api/") || /\.[a-z0-9]{2,5}$/i.test(path)) continue; // assets
      if (known.has(path) || UTILITY.has(path)) continue;
      (bad.get(path) ?? bad.set(path, new Set()).get(path)).add(page);
    }
  }
}

await Promise.all(Array.from({ length: Number(process.env.CONCURRENCY ?? 6) }, worker));

console.log(`checked ${fetched} pages`);

// A target outside the sitemap is acceptable only if it is a live page that is deliberately noindex.
const queue = [...bad.keys()];
const missingEverywhere = new Set();
async function verifyTargets() {
  while (queue.length > 0) {
    const path = queue.pop();
    try {
      const res = await get(path);
      const noindex = /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(res.body);
      if (res.status === 200 && noindex) bad.delete(path);
      else {
        bad.get(path).status = res.status;
        // A page the Indian site does not have either is missing from this database, not hidden from the UAE site:
        // it is reported but is not a UAE-only gap, so it does not fail the run.
        if (!process.env.STRICT_MISSING && res.status === 404 && (await get(path, "localhost")).status === 404) {
          missingEverywhere.add(path);
          bad.delete(path);
        }
      }
    } catch {
      /* stays in the list */
    }
  }
}
await Promise.all(Array.from({ length: Number(process.env.CONCURRENCY ?? 6) }, verifyTargets));

if (missingEverywhere.size > 0) console.log(`${missingEverywhere.size} link target(s) are missing on the Indian site too (content absent from this database), not counted`);
if (bad.size > 0) {
  console.error(`\n${bad.size} link target(s) are neither in the UAE sitemap nor a live noindex page:`);
  for (const [path, from] of [...bad].sort()) {
    console.error(`  ${path}  answers ${from.status ?? "?"}  (on ${from.size} page(s), e.g. ${[...from][0]})`);
  }
}
if (failed > 0) console.error(`${failed} page(s) in the sitemap did not load`);
// A page the sitemap lists that does not load is reported, and fails the run only when STRICT_PAGES is set:
// a CMS page whose row is missing from a bare database answers 404 although the route is listed.
process.exit(bad.size > 0 || (failed > 0 && process.env.STRICT_PAGES) ? 1 : 0);
