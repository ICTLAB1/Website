/**
 * The admin price panel: edit a price, see it on the public page and in the history, refuse bad input,
 * and apply a brand-wide percentage only after the confirmation tick. Restores what it changed.
 * Needs VERIFY_DB (default ictlab) and a running server on :3000 with the seeded admin.
 */
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";

const BASE = "http://localhost:3000";
const DB = process.env.VERIFY_DB ?? "ictlab";
const sql = (s) =>
  execFileSync("su", ["postgres", "-c", `psql -tA -d ${DB} -c ${JSON.stringify(s.replace(/\s+/g, " "))}`], { encoding: "utf8" }).trim();
const SKU = "ADB-AE-TEAM-A1";
const SLUG = "adobe-after-effects-teams";
const row = () => sql(`select "listPriceMinor"||'|'||coalesce("salePriceMinor"::text,'') from "ProductVariant" where sku='${SKU}'`);

const results = [];
const check = (n, ok, d = "") => { results.push(ok); console.log(`  ${ok ? "✓" : "✗"} ${n}${ok ? "" : "  " + d}`); };
const original = row();
const [origList, origSale] = original.split("|");

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`);
await page.getByLabel("Business email").fill("admin@example.test");
await page.getByLabel("Password").fill("ChangeMe!Admin123");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL("**/admin", { timeout: 15000 });

const open = async () => { await page.goto(`${BASE}/admin/prices?q=${SKU}`, { waitUntil: "load" }); };
await open();
const list = page.getByLabel(`List price for ${SKU}`);
const sale = page.getByLabel(`Sale price for ${SKU}`);
check("panel shows the option with its current list price", (await list.inputValue()).replace(/\D/g, "") === String(Number(origList) / 100), await list.inputValue());

// Bad input is refused and changes nothing.
await list.fill("₹abc"); await page.getByRole("button", { name: "Save prices on this page" }).click();
await page.waitForTimeout(1500);
check("a malformed price is refused", row() === original && /valid|number|price/i.test(await page.locator("main").innerText()));
await open();
await list.fill("50000"); await sale.fill("60000"); await page.getByRole("button", { name: "Save prices on this page" }).click();
await page.waitForTimeout(1500);
check("a sale price above the list price is refused", row() === original);

// A valid change.
await open();
await page.getByLabel(`List price for ${SKU}`).fill("1,23,456");
await page.getByLabel(`Sale price for ${SKU}`).fill("99,000");
await page.getByRole("button", { name: "Save prices on this page" }).click();
await page.waitForTimeout(2000);
check("list and sale price are stored in paise", row() === "12345600|9900000", row());
check("a price history row was written", Number(sql(`select count(*) from "Price" where "variantId"=(select id from "ProductVariant" where sku='${SKU}') and "effectiveFrom">now()-interval '2 minutes'`)) >= 1);
check("an audit entry was written", Number(sql(`select count(*) from "AuditLog" where action like 'admin.prices%' and "createdAt">now()-interval '2 minutes'`)) >= 1);
const pub = await ctx.newPage();
await pub.goto(`${BASE}/products/${SLUG}`, { waitUntil: "load" });
const txt = await pub.locator("main").innerText();
check("the public product page shows the new price at once", /99,000|1,23,456/.test(txt), txt.slice(0, 200));

// Brand-wide change needs the tick.
const before = sql(`select sum("listPriceMinor") from "ProductVariant" v join "Product" p on p.id=v."productId" join "Brand" b on b.id=p."brandId" where b.slug='adobe' and v."deletedAt" is null`);
await page.goto(`${BASE}/admin/prices`, { waitUntil: "load" });
await page.locator('select[name="brand"]').last().selectOption({ label: "Adobe" }).catch(async () => page.locator('select[name="brand"]').last().selectOption("adobe"));
await page.locator('input[name="percent"]').fill("10");
await page.getByRole("button", { name: "Apply to the whole brand" }).click();
await page.waitForTimeout(1500);
const unticked = sql(`select sum("listPriceMinor") from "ProductVariant" v join "Product" p on p.id=v."productId" join "Brand" b on b.id=p."brandId" where b.slug='adobe' and v."deletedAt" is null`);
check("brand-wide change without the tick changes nothing", unticked === before, `${before} -> ${unticked}`);

// With the tick it applies, rounded to whole rupees. Snapshot first so the database is put back exactly.
sql(`drop table if exists _pp_bk; create table _pp_bk as select id,"listPriceMinor" l,"salePriceMinor" s from "ProductVariant"`);
await page.locator('input[name="confirm"]').check();
await page.getByRole("button", { name: "Apply to the whole brand" }).click();
await page.waitForTimeout(2500);
const after = sql(`select sum("listPriceMinor") from "ProductVariant" v join "Product" p on p.id=v."productId" join "Brand" b on b.id=p."brandId" where b.slug='adobe' and v."deletedAt" is null`);
const ratio = Number(after) / Number(before);
check("with the tick, every Adobe price rises by about 10%", ratio > 1.095 && ratio < 1.105, String(ratio));
check("no price ended with a fraction of a rupee", Number(sql(`select count(*) from "ProductVariant" where "listPriceMinor" % 100 <> 0 and id in (select id from _pp_bk where l % 100 = 0)`)) === 0);
sql(`update "ProductVariant" v set "listPriceMinor"=b.l,"salePriceMinor"=b.s from _pp_bk b where b.id=v.id`);
sql(`drop table _pp_bk`);

// Anonymous visitors cannot reach it.
const anon = await (await browser.newContext()).newPage();
const r = await anon.goto(`${BASE}/admin/prices`, { waitUntil: "load" });
check("an anonymous visitor is sent to sign in", /login/.test(anon.url()), anon.url());

// Restore.
sql(`update "ProductVariant" set "listPriceMinor"=${origList}, "salePriceMinor"=${origSale || "null"} where sku='${SKU}'`);
check("original price restored", row() === original);
await browser.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} price panel checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
