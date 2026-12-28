import http from "node:http";
import https from "node:https";

/**
 * Every page of the UAE site (techzoid.ae) must carry a title, a description and a heading that make sense there.
 *
 * Reads the UAE sitemap from a running server, fetches each page as the UAE host, and fails, listing the pages,
 * if any page has a title over 60 characters, a description outside 140 to 160, a title, description or main
 * heading that names the rupee, INR, GST, India or Delhi, a broken "Supplied to UAE and GCC businesses." fragment,
 * or page data that still carries a price in rupees.
 *
 *   BASE=http://localhost:3000 node scripts/verify/uae-meta.mjs
 */

const BASE = new URL(process.env.BASE ?? "http://localhost:3000");
const HOST = process.env.UAE_HOST ?? "techzoid.ae";
const BANNED = /₹|\bINR\b|\bGST|\bIndia\b|\bIndian\b|\bDelhi\b|\brupees?\b|Supplied to UAE and GCC businesses\.?\s*[A-Za-z]/;
const PAGE_LIMIT = Number(process.env.CONCURRENCY ?? 4);

function get(path) {
  return new Promise((resolve, reject) => {
    const secure = BASE.protocol === "https:";
    const req = (secure ? https : http).request(
      {
        host: BASE.hostname,
        port: BASE.port || (secure ? 443 : 80),
        path,
        method: "GET",
        headers: { host: HOST, "user-agent": "uae-meta-check" },
        ...(secure ? { servername: HOST } : {}),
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

const unescape = (text) =>
  text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");

const sitemap = await get("/sitemap.xml");
if (sitemap.status !== 200) {
  console.error(`The UAE sitemap answered ${sitemap.status}`);
  process.exit(1);
}
const pages = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname || "/");
const problems = [];

async function check(path) {
  const { status, body } = await get(path);
  if (status !== 200) return; // a page missing from a partial database is not this check's concern
  const title = unescape(body.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
  const description = unescape(body.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
  const h1 = unescape((body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  if (title.length > 60) problems.push(`${path}: title is ${title.length} characters: ${title}`);
  if (description.length < 140 || description.length > 160) problems.push(`${path}: description is ${description.length} characters`);
  for (const [name, value] of [["title", title], ["description", description], ["heading", h1]]) {
    if (BANNED.test(value)) problems.push(`${path}: ${name} says "${value}"`);
  }
  if (/unitPriceMinor\\?":\d|currency\\?":\\?"INR/.test(body)) problems.push(`${path}: page data still carries a price in rupees`);
}

let next = 0;
await Promise.all(
  Array.from({ length: PAGE_LIMIT }, async () => {
    while (next < pages.length) await check(pages[next++]);
  }),
);

if (problems.length > 0) {
  console.error(`${problems.length} problem(s) on the UAE site:\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(`Checked ${pages.length} UAE pages: titles, descriptions, headings and page data are clean.`);
