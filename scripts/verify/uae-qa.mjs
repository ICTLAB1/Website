/**
 * A browser pass over the UAE site at three screen sizes.
 *
 * For each page and size it records: the HTTP status, whether the page scrolls sideways, the number of <h1>,
 * images that failed to load, links with an empty or "#" address, and whether the page title and description exist.
 * It fails (exit 1) on any status other than 200, any sideways scroll, anything other than one <h1>, a broken image,
 * or a dead link.
 *
 *   QA_BASE=https://techzoid.ae node scripts/verify/uae-qa.mjs
 *   QA_CHROMIUM=/opt/pw-browsers/chromium  (when the installed Playwright expects another browser build)
 *   QA_BASE=http://localhost:3100 QA_HOST=techzoid.ae node scripts/verify/uae-qa.mjs   (local server, Host header mapped)
 *
 * Needs Playwright (`require("playwright")`). Third-party measurement hosts are blocked so a slow tag cannot
 * stall a page, and the Christmas pop-up and the cookie notice are not clicked: they are overlays and not layout.
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = process.env.QA_BASE ?? "https://techzoid.ae";
const HOST = process.env.QA_HOST ?? "";
const PAGES = (process.env.QA_PAGES ?? "/,/products,/microsoft-365,/adobe,/autodesk,/autocad,/enquiry,/contact,/search,/terms,/privacy,/refund-policy,/delivery-policy,/cookie-policy,/legal-notice,/acceptable-use-policy,/website-disclaimer,/accessibility,/support-policy,/service-level-agreement,/blog,/industries,/services,/about").split(",");
const SIZES = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "mobile", width: 390, height: 844 },
];

const browser = await chromium.launch({
  ...(process.env.QA_CHROMIUM ? { executablePath: process.env.QA_CHROMIUM } : {}),
  ...(HOST ? { args: [`--host-resolver-rules=MAP ${HOST} 127.0.0.1:${new URL(BASE).port}`] } : {}),
});
const rows = [];
for (const size of SIZES) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  await context.route(/googletagmanager|google-analytics|facebook|doubleclick/, (r) => r.abort());
  for (const path of PAGES) {
    const page = await context.newPage();
    const url = HOST ? `http://${HOST}${path}` : `${BASE}${path}`;
    let status = 0;
    const row = { size: size.name, path, status, overflow: false, h1: 0, brokenImages: 0, deadLinks: 0, title: false, description: false, note: "" };
    try {
      const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
      row.status = res?.status() ?? 0;
      await page.waitForTimeout(2500);
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
      await page.waitForTimeout(800);
      Object.assign(row, await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        h1: document.querySelectorAll("h1").length,
        brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc && !i.closest("[hidden]")).length,
        deadLinks: [...document.querySelectorAll("a")].filter((a) => { const h = (a.getAttribute("href") ?? "").trim(); return h === "" || h === "#"; }).length,
        title: document.title.trim().length > 0,
        description: Boolean(document.querySelector('meta[name="description"]')?.getAttribute("content")),
      })));
    } catch (error) {
      row.note = String(error.message).slice(0, 80);
    }
    rows.push(row);
    await page.close();
  }
  await context.close();
}
await browser.close();

const bad = rows.filter((r) => r.status !== 200 || r.overflow || r.h1 !== 1 || r.brokenImages || r.deadLinks || !r.title || !r.description || r.note);
console.log(`${rows.length} page views, ${bad.length} with a problem`);
for (const r of bad) console.log(JSON.stringify(r));
process.exit(bad.length ? 1 : 0);
