import { chromium } from "playwright";
import { execFileSync } from "node:child_process";

/**
 * The reseller portal, end to end.
 *
 * Proves the rules that matter more than the screens: a reseller cannot order
 * until approved, is charged the tier price (not list), cannot go past the
 * credit limit, can see only their own orders, and a cancelled order puts the
 * money back. Runs against a local server and database.
 *
 *   BASE=http://localhost:3101 PGURL=postgresql://... node scripts/verify/reseller.mjs
 */

const BASE = process.env.BASE ?? "http://localhost:3101";
const PGURL = process.env.PGURL ?? "postgresql://postgres:pw123@127.0.0.1:5432/tzcamp";
const results = [];
const check = (name, ok, detail = "") => {
  results.push(Boolean(ok));
  console.log(`  ${ok ? "✓" : "✗"} ${name}${ok || !detail ? "" : ` — ${detail}`}`);
};
const sql = (statement) => execFileSync("psql", [PGURL, "-tA", "-c", statement], { encoding: "utf8" }).trim();

const stamp = Date.now().toString().slice(-6);
const HASH = "$2b$12$Y1EnHFQUoF4sKzWulgpRre1IGREZUDi/nFfN6QycEnigobTHRMj5e";
const password = "CorrectHorse9";
const adminEmail = `rs_admin${stamp}@example.test`;
sql(`insert into "User" (id, email, "passwordHash", name, role, "emailVerified", "createdAt", "updatedAt") values ('rsa${stamp}', '${adminEmail}', '${HASH}', 'Probe Admin', 'ADMIN', now(), now(), now())`);
sql(`insert into "ResellerTier" (id, name, "discountBps", "displayOrder", "createdAt", "updatedAt") values ('rst${stamp}', 'Verify 10%', 1000, 99, now(), now())`);

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });

async function register(name, company) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const email = `rs_${name}${stamp}@example.test`;
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
  await page.getByLabel("Full name").fill(`Probe ${name}`);
  await page.getByLabel("Company name").fill(company);
  await page.getByLabel("Business email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/account", { timeout: 20000 }).catch(async (e) => { console.log("REGISTER:", page.url(), (await page.locator("main").innerText()).slice(0, 300)); throw e; });
  return { context, page, email };
}
async function signInAdmin() {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "load" });
  await page.getByLabel("Business email").fill(adminEmail);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/admin/, { timeout: 20000 });
  return { context, page };
}
const text = async (page) => (await page.locator("body").innerText()).replace(/\s+/g, " ");

try {
  const a = await register("alpha", `Alpha Resellers ${stamp}`);
  const b = await register("bravo", `Bravo Resellers ${stamp}`);
  const admin = await signInAdmin();

  // Before applying
  await a.page.goto(`${BASE}/partner`, { waitUntil: "load" });
  check("a stranger is offered the application, not the portal", (await text(a.page)).includes("Become a reseller"));
  await a.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  check("the marketplace is closed to an unapproved account", !(await text(a.page)).includes("Place order"));

  // Apply
  await a.page.goto(`${BASE}/partner/apply`, { waitUntil: "load" });
  await a.page.getByLabel("Your name").fill("Probe Alpha");
  await a.page.getByLabel(/I confirm the details/).check();
  await a.page.getByRole("button", { name: "Submit application" }).click();
  await a.page.getByRole("heading", { name: /under review/ }).waitFor({ timeout: 10000 });
  check("an application is accepted", true);
  await a.page.goto(`${BASE}/partner`, { waitUntil: "load" });
  check("a pending applicant sees the review notice", (await text(a.page)).includes("under review"));

  // Approve
  const accountId = sql(`select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name='Alpha Resellers ${stamp}'`);
  await admin.page.goto(`${BASE}/admin/resellers/${accountId}`, { waitUntil: "load" });
  await admin.page.getByLabel("Pricing tier").selectOption("rst" + stamp);
  await admin.page.getByLabel(/Credit limit/).fill("100000");
  await admin.page.getByRole("button", { name: "Approve" }).click();
  await admin.page.getByText("Saved.").first().waitFor({ timeout: 10000 });
  check("staff can approve with a tier and a credit limit", sql(`select status from "ResellerAccount" where id='${accountId}'`) === "APPROVED");

  // Customer + agreement
  await a.page.goto(`${BASE}/partner/customers`, { waitUntil: "load" });
  await a.page.getByLabel("Business name").fill("Contoso Probe");
  await a.page.getByLabel("Microsoft tenant domain").fill(`contoso${stamp}.onmicrosoft.com`);
  await a.page.getByRole("button", { name: "Add customer" }).click();
  await a.page.getByText("Customer added").waitFor({ timeout: 10000 });
  check("a customer can be added", true);
  await a.page.goto(`${BASE}/partner/customers`, { waitUntil: "load" });
  await a.page.getByLabel("Accepted by").fill("Probe Signatory");
  await a.page.getByLabel(/has accepted the Microsoft Customer Agreement/).check();
  await a.page.getByRole("button", { name: "Record acceptance" }).click();
  await a.page.getByText("Agreement recorded").first().waitFor({ timeout: 10000 });
  check("the customer's agreement is recorded", true);

  // Order: the cheapest orderable variant, 2 seats
  const variant = sql(`select v.id||'|'||v."listPriceMinor" from "ProductVariant" v join "Product" p on p.id=v."productId" join "Brand" br on br.id=p."brandId" where br.slug='microsoft' and v."licenceType" in ('CSP','SUBSCRIPTION_ANNUAL','SUBSCRIPTION_MONTHLY') and v."listPriceMinor">0 and v."salePriceMinor" is null and v."deletedAt" is null and p.status='ACTIVE' order by v."listPriceMinor" limit 1`);
  const [variantId, listPrice] = variant.split("|");
  await a.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  await a.page.getByLabel("Order for").selectOption({ index: 1 });
  await a.page.locator(`input[name="seats_${variantId}"]`).fill("2");
  await a.page.getByRole("button", { name: "Place order" }).click();
  await a.page.getByText(/Order RSO-[A-Z0-9-]+ placed/).waitFor({ timeout: 15000 });
  const line = sql(`select "unitMinor"||'|'||"seats" from "ResellerOrderLine" l join "ResellerOrder" o on o.id=l."orderId" where o."resellerId"='${accountId}' limit 1`);
  const expectedUnit = Math.round(Number(listPrice) * 0.9);
  check("the order is priced at the tier discount, not list", line === `${expectedUnit}|2`, `${line} vs ${expectedUnit}`);
  const owed = Number(sql(`select coalesce(sum("amountMinor"),0) from "ResellerLedgerEntry" where "resellerId"='${accountId}'`));
  const total = Number(sql(`select "totalMinor" from "ResellerOrder" where "resellerId"='${accountId}' limit 1`));
  check("placing the order charges the ledger by its total", owed === total && total > 0, `${owed} vs ${total}`);

  // Over the credit limit
  sql(`update "ResellerAccount" set "creditLimitMinor"=${total + 100} where id='${accountId}'`);
  await a.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  await a.page.getByLabel("Order for").selectOption({ index: 1 });
  await a.page.locator(`input[name="seats_${variantId}"]`).fill("500");
  await a.page.getByRole("button", { name: "Place order" }).click();
  await a.page.getByText(/more than the credit available/).waitFor({ timeout: 15000 });
  check("an order past the credit limit is refused", sql(`select count(*) from "ResellerOrder" where "resellerId"='${accountId}'`) === "1");

  // Isolation
  const ref = sql(`select reference from "ResellerOrder" where "resellerId"='${accountId}'`);
  const response = await b.page.goto(`${BASE}/partner/orders/${ref}`, { waitUntil: "load" });
  check("another reseller cannot open this order", response?.status() === 404 || !(await text(b.page)).includes(ref));
  await a.page.goto(`${BASE}/partner/orders/${ref}`, { waitUntil: "load" });
  check("its own reseller can", (await text(a.page)).includes(ref));

  // Staff fulfilment
  await admin.page.goto(`${BASE}/admin/reseller-orders/${ref}`, { waitUntil: "load" });
  await admin.page.getByRole("button", { name: "Mark submitted to Microsoft" }).click();
  await admin.page.waitForTimeout(2000);
  check("staff can mark an order submitted", sql(`select status from "ResellerOrder" where reference='${ref}'`) === "SUBMITTED");
  await admin.page.goto(`${BASE}/admin/reseller-orders/${ref}`, { waitUntil: "load" });
  await admin.page.getByRole("button", { name: "Mark provisioned" }).click();
  await admin.page.waitForTimeout(1500);
  check("provisioning without a subscription ID is refused", sql(`select status from "ResellerOrder" where reference='${ref}'`) === "SUBMITTED");
  await admin.page.getByLabel(/Microsoft subscription ID/).fill("sub-probe-123");
  await admin.page.getByRole("button", { name: "Mark provisioned" }).click();
  await admin.page.waitForTimeout(2000);
  check("staff can provision with a subscription ID", sql(`select "subscriptionRef" from "ResellerOrderLine" l join "ResellerOrder" o on o.id=l."orderId" where o.reference='${ref}'`) === "sub-probe-123");
  await a.page.goto(`${BASE}/partner/orders/${ref}`, { waitUntil: "load" });
  check("the reseller sees the subscription ID", (await text(a.page)).includes("sub-probe-123"));

  // Invoice, raised when provisioned
  const invoiceNo = sql(`select number from "ResellerInvoice" i join "ResellerOrder" o on o.id=i."orderId" where o.reference='${ref}'`);
  check("provisioning issues a numbered invoice", /^TZR\/\d{4}-\d{2}\/\d{5}$/.test(invoiceNo), invoiceNo);
  const invTotals = sql(`select i."totalMinor"=o."totalMinor" and i."taxMinor"=o."taxMinor" from "ResellerInvoice" i join "ResellerOrder" o on o.id=i."orderId" where o.reference='${ref}'`);
  check("the invoice matches what the reseller was charged", invTotals === "t");
  await a.page.goto(`${BASE}/partner/invoices`, { waitUntil: "load" });
  check("the reseller lists the invoice", (await text(a.page)).includes(invoiceNo));
  const invPage = await a.page.goto(`${BASE}/partner/invoices/${encodeURIComponent(invoiceNo)}`, { waitUntil: "load" });
  check("and can open it", invPage?.status() === 200 && (await text(a.page)).includes("Tax invoice"));
  const bInv = await b.page.goto(`${BASE}/partner/invoices/${encodeURIComponent(invoiceNo)}`, { waitUntil: "load" });
  check("another reseller cannot open it", bInv?.status() === 404 || !(await text(b.page)).includes("Tax invoice"));

  // Change request: reduce seats
  await a.page.goto(`${BASE}/partner/orders/${ref}`, { waitUntil: "load" });
  await a.page.getByLabel(/Seats to keep/).fill("1");
  await a.page.getByRole("button", { name: "Send request" }).click();
  await a.page.waitForTimeout(2000);
  check("a reseller can request a seat reduction", sql(`select count(*) from "ResellerChangeRequest" c join "ResellerOrder" o on o.id=c."orderId" where o.reference='${ref}' and c.status='OPEN' and c.seats=1`) === "1");
  await admin.page.goto(`${BASE}/admin/reseller-orders/changes`, { waitUntil: "load" });
  await admin.page.getByLabel(/What the reseller will read/).first().fill("Reduced in Partner Center");
  await admin.page.getByRole("button", { name: "Answer" }).first().click();
  await admin.page.waitForTimeout(2000);
  check("staff can answer it", sql(`select c.status from "ResellerChangeRequest" c join "ResellerOrder" o on o.id=c."orderId" where o.reference='${ref}'`) === "DONE");

  // Channel and margin
  await admin.page.goto(`${BASE}/admin/reseller-orders/${ref}`, { waitUntil: "load" });
  await admin.page.locator('select[name="channel"]').selectOption("INGRAM");
  await admin.page.getByLabel("Channel order number").fill("ING-TEST-1");
  await admin.page.getByLabel(/Cost per seat/).first().fill("1");
  await admin.page.getByRole("button", { name: "Save", exact: true }).first().click();
  await admin.page.waitForTimeout(2000);
  check("staff can record the channel, its order number and cost", sql(`select channel||'|'||"channelOrderRef" from "ResellerOrder" where reference='${ref}'`) === "INGRAM|ING-TEST-1" && sql(`select "costUnitMinor" from "ResellerOrderLine" l join "ResellerOrder" o on o.id=l."orderId" where o.reference='${ref}'`) === "100");
  const exp = await admin.context.request.get(`${BASE}/admin/reseller-orders/export?channel=INGRAM`);
  check("the to-do sheet downloads as CSV", exp.status() === 200 && (exp.headers()["content-type"] ?? "").includes("text/csv") && (await exp.text()).startsWith("Order,"));
  const expDenied = await a.context.request.get(`${BASE}/admin/reseller-orders/export`, { maxRedirects: 0 });
  check("a reseller cannot download it", expDenied.status() !== 200);

  // Withdraw a fresh order and see the money come back
  sql(`update "ResellerAccount" set "creditLimitMinor"=100000000 where id='${accountId}'`);
  await a.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  await a.page.getByLabel("Order for").selectOption({ index: 1 });
  await a.page.locator(`input[name="seats_${variantId}"]`).fill("1");
  await a.page.getByRole("button", { name: "Place order" }).click();
  await a.page.getByText(/Order RSO-[A-Z0-9-]+ placed/).waitFor({ timeout: 15000 });
  const before = Number(sql(`select sum("amountMinor") from "ResellerLedgerEntry" where "resellerId"='${accountId}'`));
  const ref2 = sql(`select reference from "ResellerOrder" where "resellerId"='${accountId}' and status='PLACED'`);
  await a.page.goto(`${BASE}/partner/orders/${ref2}`, { waitUntil: "load" });
  await a.page.getByRole("button", { name: "Withdraw this order" }).click();
  await a.page.getByText("Order withdrawn").waitFor({ timeout: 10000 });
  const after = Number(sql(`select sum("amountMinor") from "ResellerLedgerEntry" where "resellerId"='${accountId}'`));
  check("withdrawing an order reverses its charge", after < before && sql(`select status from "ResellerOrder" where reference='${ref2}'`) === "CANCELLED");

  // Import a distributor sheet
  await a.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  await a.page.getByLabel("Order for").selectOption({ index: 1 });
  await a.page.locator(`input[name="seats_${variantId}"]`).fill("1");
  await a.page.getByRole("button", { name: "Place order" }).click();
  await a.page.getByText(/Order RSO-[A-Z0-9-]+ placed/).waitFor({ timeout: 15000 });
  const ref3 = sql(`select reference from "ResellerOrder" where "resellerId"='${accountId}' and status='PLACED'`);
  await admin.page.goto(`${BASE}/admin/reseller-orders/import`, { waitUntil: "load" });
  await admin.page.getByLabel(/Pasted sheet/).fill(`Order,Status,Distributor order,Subscription,Renews\n${ref3},Provisioned,SVX-77,sub-import-1,2027-11-29\nRSO-NOPE,Submitted,X,,`);
  await admin.page.getByRole("button", { name: "Apply results" }).click();
  await admin.page.getByText(/1 order updated/).waitFor({ timeout: 10000 }).catch(async (e) => { console.log("IMPORT:", (await admin.page.locator("main").innerText()).slice(-600)); throw e; });
  check("a pasted distributor sheet updates the order and reports the bad row", sql(`select status||'|'||"channelOrderRef" from "ResellerOrder" where reference='${ref3}'`) === "PROVISIONED|SVX-77" && (await text(admin.page)).includes("RSO-NOPE"));
  const seq = sql(`select count(distinct number) from "ResellerInvoice" where "resellerId"='${accountId}'`);
  check("each provisioned order has its own invoice number", seq === "2", seq);
  await a.page.goto(`${BASE}/partner/renewals`, { waitUntil: "load" });
  check("the renewal date shows on the renewals page", (await text(a.page)).includes("Contoso Probe"));
  await a.page.goto(`${BASE}/partner/reports`, { waitUntil: "load" });
  check("the sales report lists the customer", (await text(a.page)).includes("Contoso Probe"));

  // Optional screenshots for review: SHOTS=/some/dir
  if (process.env.SHOTS) {
    const shot = async (page, path, name) => { await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" }); await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: false }); };
    await shot(a.page, "/partner", "partner-dashboard");
    await shot(a.page, "/partner/marketplace", "partner-marketplace");
    await shot(a.page, "/partner/customers", "partner-customers");
    await shot(a.page, `/partner/orders/${ref}`, "partner-order");
    await shot(a.page, "/partner/statement", "partner-statement");
    await shot(admin.page, "/admin/resellers", "admin-resellers");
    await shot(admin.page, `/admin/resellers/${accountId}`, "admin-reseller");
    await shot(admin.page, `/admin/reseller-orders?status=all`, "admin-orders");
    await shot(admin.page, `/admin/reseller-orders/${ref}`, "admin-order");
    await shot(a.page, "/partner/renewals", "partner-renewals");
    await shot(a.page, "/partner/invoices", "partner-invoices");
    await shot(a.page, `/partner/invoices/${encodeURIComponent(invoiceNo)}`, "partner-invoice");
    await shot(a.page, "/partner/reports", "partner-reports");
    await shot(a.page, "/partner/account", "partner-account");
    await shot(admin.page, "/admin/reseller-orders/import", "admin-import");
  }

  // A viewer cannot spend the company's credit
  sql(`update "User" set "companyRole"='VIEWER' where email='${a.email}'`);
  await a.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  await a.page.getByLabel("Order for").selectOption({ index: 1 });
  await a.page.locator(`input[name="seats_${variantId}"]`).fill("1");
  const before3 = sql(`select count(*) from "ResellerOrder" where "resellerId"='${accountId}'`);
  await a.page.getByRole("button", { name: "Place order" }).click();
  await a.page.waitForTimeout(2500);
  check("a view-only colleague cannot place an order", sql(`select count(*) from "ResellerOrder" where "resellerId"='${accountId}'`) === before3);
  sql(`update "User" set "companyRole"='ADMIN' where email='${a.email}'`);

  // Archive the customer
  await a.page.goto(`${BASE}/partner/customers`, { waitUntil: "load" });
  await a.page.getByText("Edit or archive").first().click();
  await a.page.getByRole("button", { name: "Archive customer" }).click();
  await a.page.waitForTimeout(2500);
  check("a finished customer can be archived", sql(`select "deletedAt" is not null from "ResellerCustomer" where "resellerId"='${accountId}'`) === "t");

  // A customer-role account cannot reach admin
  await a.page.goto(`${BASE}/admin/resellers`, { waitUntil: "load" });
  check("a reseller cannot open the admin screens", !(await text(a.page)).includes("Pricing tiers"));
} finally {
  await browser.close();
  for (const statement of [
    `delete from "ResellerChangeRequest" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerInvoice" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerLedgerEntry" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerOrder" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerCustomer" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerAccount" where "companyId" in (select id from "Company" where name like '%Resellers ${stamp}')`,
    `delete from "ResellerTier" where id='rst${stamp}'`,
    `delete from "User" where email like 'rs_%${stamp}@example.test'`,
    `delete from "Company" where name like '%Resellers ${stamp}'`,
  ]) {
    try { sql(statement); } catch (error) { console.log("cleanup:", String(error.message).split("\n")[0]); }
  }
}
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
