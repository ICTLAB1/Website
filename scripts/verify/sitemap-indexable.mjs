import http from "node:http";
import https from "node:https";

/**
 * No page listed in a sitemap may tell search engines not to index it.
 *
 * Reads the sitemap of each site from a running server, fetches every page in it and fails if a page that loads
 * carries a robots meta tag or an X-Robots-Tag header with noindex. A sitemap is a list of pages offered for the
 * index, so a noindex page in it is a contradiction (it is what happened to /adobe, /autodesk and /autocad on the
 * UAE site). A page that does not load is reported, and fails the run only when STRICT_PAGES is set.
 *
 *   BASE=http://localhost:3000 node scripts/verify/sitemap-indexable.mjs
 *   BASE=https://techzoidtechnologies.com HOSTS=techzoidtechnologies.com,techzoid.ae  (against the live sites)
 *
 * HOSTS is the list of Host headers to check, one site each; the default is the Indian site (localhost) and the
 * UAE site (techzoid.ae), which the same server answers by Host header.
 */

const BASE = new URL(process.env.BASE ?? "http://localhost:3000");
const HOSTS = (process.env.HOSTS ?? "localhost,techzoid.ae").split(",").map((h) => h.trim()).filter(Boolean);
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 6);

function get(path, host) {
  return new Promise((resolve, reject) => {
    const secure = BASE.protocol === "https:";
    // The live sites answer on their own names; locally the Host header picks the site.
    const target = secure && host !== BASE.hostname ? host : BASE.hostname;
    const req = (secure ? https : http).request(
      {
        host: target,
        port: BASE.port || (secure ? 443 : 80),
        path,
        method: "GET",
        headers: { host, "user-agent": "sitemap-indexable-check" },
        ...(secure ? { servername: host } : {}),
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body, header: String(res.headers["x-robots-tag"] ?? "") }));
      },
    );
    req.setTimeout(60_000, () => req.destroy(new Error(`timeout: ${path}`)));
    req.on("error", reject);
    req.end();
  });
}

let problems = 0;
for (const host of HOSTS) {
  const sitemap = await get("/sitemap.xml", host);
  if (sitemap.status !== 200) {
    console.error(`${host}: the sitemap answered ${sitemap.status}`);
    problems += 1;
    continue;
  }
  const pages = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const noindex = [];
  const failed = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < pages.length) {
        const page = pages[next++];
        try {
          const res = await get(page, host);
          if (res.status !== 200) {
            failed.push(`${page} (${res.status})`);
            continue;
          }
          const meta = [...res.body.matchAll(/<meta[^>]+name="(?:robots|googlebot)"[^>]+content="([^"]*)"/gi)].map((m) => m[1]);
          if ([...meta, res.header].some((value) => /noindex/i.test(value))) noindex.push(page);
        } catch (error) {
          failed.push(`${page} (${error.message})`);
        }
      }
    }),
  );
  console.log(`${host}: ${pages.length} pages in the sitemap, ${noindex.length} noindex, ${failed.length} did not load`);
  if (noindex.length > 0) {
    problems += 1;
    console.error(`  noindex pages in the ${host} sitemap:\n    ${noindex.sort().join("\n    ")}`);
  }
  if (failed.length > 0) {
    console.error(`  did not load: ${failed.slice(0, 20).join(", ")}${failed.length > 20 ? ", …" : ""}`);
    if (process.env.STRICT_PAGES) problems += 1;
  }
}
process.exit(problems > 0 ? 1 : 0);
