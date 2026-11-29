import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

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
const LOG = process.env.LOG ?? "/tmp/start.log";
const SECRET = process.env.AUTH_SECRET ?? "";
const PDF = `/tmp/reseller-verify-${process.pid}.pdf`;
writeFileSync(PDF, "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
const mails = () => readFileSync(LOG, "utf8");
const mailed = (subject) => mails().includes(subject);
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

// A dirham rate for the international scenario, set early so the settings cache has refreshed by then, and put back afterwards.
const hadSettings = sql(`select count(*) from "SiteSettings" where id='singleton'`) === "1";
const prevAed = hadSettings ? sql(`select coalesce("aedRatePaise"::text, '') from "SiteSettings" where id='singleton'`) : "";
if (!hadSettings) sql(`insert into "SiteSettings" (id, "updatedAt") values ('singleton', now())`);
sql(`update "SiteSettings" set "aedRatePaise" = 2260 where id='singleton'`);

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });

async function register(name, company, next = "") {
  const context = await browser.newContext();
  const page = await context.newPage();
  const email = `rs_${name}${stamp}@example.test`;
  await page.goto(`${BASE}/register${next ? `?next=${encodeURIComponent(next)}` : ""}`, { waitUntil: "networkidle" });
  await page.getByLabel("Full name").fill(`Probe ${name}`);
  await page.getByLabel("Company name").fill(company);
  await page.getByLabel("Business email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL(next ? `**${next}` : "**/account", { timeout: 20000 }).catch(async (e) => { console.log("REGISTER:", page.url(), (await page.locator("main").innerText()).slice(0, 300)); throw e; });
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
const snap = async (page, name, full = true) => {
  if (!process.env.SHOTS) return;
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: full });
};
const setField = async (page, name, value) => {
  const el = page.locator(`[name="${name}"]`).first();
  const tag = await el.evaluate((n) => n.tagName);
  if (tag === "SELECT") await el.selectOption(value);
  else await el.fill(String(value));
};
const COMMON = { entityType: "Private limited company", registrationNumber: "REG-12345", yearsInBusiness: "6", addressLine1: "1 Test Road", city: "Mumbai", postcode: "400001", contactName: "Probe Alpha", financeContactName: "Fin Probe", financeContactEmail: "finance@example.test", signatoryName: "Sig Probe", signatoryTitle: "Director", businessNote: "We sell Microsoft 365 to SMEs.", ref1Name: "Ref One", ref1Email: "ref1@example.test", requestedPaymentTerms: "Net 30" };
const text = async (page) => (await page.locator("body").innerText()).replace(/\s+/g, " ");

try {
  const a = await register("alpha", `Alpha Resellers ${stamp}`);
  const b = await register("bravo", `Bravo Resellers ${stamp}`);
  const admin = await signInAdmin();

  // Onboarding
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${BASE}/partner/apply`, { waitUntil: "load" });
  await snap(visitor, "ob-1-landing");
  check("a visitor sees the public application page", (await text(visitor)).includes("Create an account and apply"));
  await a.page.goto(`${BASE}/partner`, { waitUntil: "load" });
  check("a stranger is sent to apply, not the portal", a.page.url().includes("/partner/apply"));
  await a.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  check("the marketplace is closed to an unapproved account", !(await text(a.page)).includes("Place order"));

  await a.page.goto(`${BASE}/partner/onboarding`, { waitUntil: "load" });
  await snap(a.page, "ob-2-country");
  await a.page.locator('select[name="country"]').selectOption("IN");
  await a.page.getByRole("button", { name: "Continue" }).click();
  await a.page.getByText("1. Your business").waitFor({ timeout: 10000 });
  await snap(a.page, "ob-2-empty-form");
  for (const [k, v] of Object.entries({ ...COMMON, taxId: "27AAPFU0939F1ZV", pan: "AAPFU0939F", state: "Maharashtra" })) await setField(a.page, k, v);
  await a.page.getByRole("button", { name: "Save your details" }).click();
  await a.page.getByText(/Saved\. You can leave/).waitFor({ timeout: 10000 });
  await a.page.waitForTimeout(1000);
  check("the form shows what was just saved", (await a.page.locator('select[name="entityType"]').inputValue()) === "Private limited company");
  const accountId = sql(`select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name='Alpha Resellers ${stamp}'`);
  check("the application is saved as a draft", sql(`select status from "ResellerAccount" where id='${accountId}'`) === "DRAFT");
  check("registration details are written to the company record", sql(`select gstin||'|'||pan from "Company" where name='Alpha Resellers ${stamp}'`) === "27AAPFU0939F1ZV|AAPFU0939F" && sql(`select country||'|'||"billingCurrency"||'|'||"taxMode" from "ResellerAccount" where id='${accountId}'`) === "IN|INR|INDIAN_GST");

  await a.page.locator('input[name="declaration"], input[name="compliance"], input[name="dataConsent"]').evaluateAll((els) => els.forEach((e) => e.click()));
  await a.page.getByRole("button", { name: "Submit application" }).click();
  await a.page.getByText(/Before you submit, please add/).waitFor({ timeout: 10000 });
  await snap(a.page, "ob-3-submit-refused");
  check("submitting without the required documents is refused", sql(`select status from "ResellerAccount" where id='${accountId}'`) === "DRAFT");

  for (const kind of ["GST_CERTIFICATE", "PAN"]) {
    await a.page.locator('select[name="kind"]').selectOption(kind);
    await a.page.locator('input[name="document"]').setInputFiles(PDF);
    await a.page.getByRole("button", { name: "Upload", exact: true }).click();
    await a.page.waitForTimeout(2000);
  }
  await a.page.reload({ waitUntil: "load" });
  await snap(a.page, "ob-4-documents");
  check("both required documents upload", sql(`select count(*) from "ResellerKycDocument" where "accountId"='${accountId}'`) === "2");
  await a.page.reload({ waitUntil: "load" });
  await a.page.locator('input[name="declaration"], input[name="compliance"], input[name="dataConsent"]').evaluateAll((els) => els.forEach((e) => e.click()));
  await a.page.getByRole("button", { name: "Submit application" }).click();
  await a.page.getByRole("heading", { name: "Your application" }).waitFor({ timeout: 10000 });
  check("a complete application can be submitted", sql(`select status from "ResellerAccount" where id='${accountId}'`) === "APPLIED");
  check("the applicant is emailed a confirmation", mailed("We have received your reseller application"));
  await a.page.goto(`${BASE}/partner`, { waitUntil: "load" });
  await snap(a.page, "ob-5-submitted");
  check("a pending applicant sees the review notice", (await text(a.page)).includes("under review"));

  // Staff send it back, the applicant fixes and resubmits
  await admin.page.goto(`${BASE}/admin/resellers/${accountId}`, { waitUntil: "load" });
  await snap(admin.page, "ob-6-staff-review");
  await admin.page.getByLabel(/What should they add or correct/).fill("Please add a cancelled cheque.");
  await admin.page.getByRole("button", { name: "Ask for more information" }).click();
  await admin.page.waitForTimeout(2500);
  check("staff can ask for more information", sql(`select status from "ResellerAccount" where id='${accountId}'`) === "INFO_REQUESTED");
  check("and the applicant is emailed", mailed("We need a little more for your reseller application"));
  await a.page.goto(`${BASE}/partner`, { waitUntil: "load" });
  check("the applicant lands back on the application with the request", a.page.url().includes("/partner/onboarding") && (await text(a.page)).includes("Please add a cancelled cheque"));
  await snap(a.page, "ob-7-info-requested");
  await a.page.locator('input[name="declaration"], input[name="compliance"], input[name="dataConsent"]').evaluateAll((els) => els.forEach((e) => e.click()));
  await a.page.getByRole("button", { name: "Submit again" }).click();
  await a.page.waitForTimeout(2500);
  check("and can resubmit", sql(`select status from "ResellerAccount" where id='${accountId}'`) === "APPLIED");

  // Approve (and mark a document checked first)
  await admin.page.goto(`${BASE}/admin/resellers/${accountId}`, { waitUntil: "load" });
  await admin.page.getByRole("button", { name: "Mark as checked" }).first().click();
  await admin.page.waitForTimeout(2000);
  check("staff can mark a KYC document as checked", sql(`select count(*) from "Document" where "verifiedAt" is not null and reference in (select "documentRef" from "ResellerKycDocument" where "accountId"='${accountId}')`) === "1");
  await admin.page.goto(`${BASE}/admin/resellers/${accountId}`, { waitUntil: "load" });
  await admin.page.getByLabel("Pricing tier").selectOption("rst" + stamp);
  await admin.page.getByLabel(/Credit limit/).fill("100000");
  await admin.page.getByRole("button", { name: "Approve" }).click();
  await admin.page.getByText("Saved.").first().waitFor({ timeout: 10000 });
  await snap(admin.page, "ob-8-approved");
  check("staff can approve with a tier and a credit limit", sql(`select status from "ResellerAccount" where id='${accountId}'`) === "APPROVED");
  check("and the reseller is emailed the decision", mailed("You are approved to resell"));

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
  await a.page.getByLabel("Your PO or reference").fill("PO-VERIFY-1");
  await a.page.getByRole("button", { name: "Place order" }).click();
  await a.page.getByText(/Order RSO-[A-Z0-9-]+ placed/).waitFor({ timeout: 15000 });
  const line = sql(`select "unitMinor"||'|'||"seats" from "ResellerOrderLine" l join "ResellerOrder" o on o.id=l."orderId" where o."resellerId"='${accountId}' limit 1`);
  const expectedUnit = Math.round(Number(listPrice) * 0.9);
  check("the order is priced at the tier discount, not list", line === `${expectedUnit}|2`, `${line} vs ${expectedUnit}`);
  const owed = Number(sql(`select coalesce(sum("amountMinor"),0) from "ResellerLedgerEntry" where "resellerId"='${accountId}'`));
  const total = Number(sql(`select "totalMinor" from "ResellerOrder" where "resellerId"='${accountId}' limit 1`));
  check("the reseller's own reference is kept on the order", sql(`select "customerRef" from "ResellerOrder" where "resellerId"='${accountId}'`) === "PO-VERIFY-1");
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
  check("and the reseller is emailed that update", mailed(`Order ${ref}: Your order is now: Submitted to Microsoft`));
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

  // Invoices are uploaded by hand, never generated
  check("provisioning does not generate an invoice", sql(`select count(*) from "ResellerInvoice" i join "ResellerOrder" o on o.id=i."orderId" where o.reference='${ref}'`) === "0");
  const invoiceNo = `INV-${stamp}`;
  await admin.page.goto(`${BASE}/admin/reseller-orders/${ref}`, { waitUntil: "load" });
  await admin.page.getByLabel("Invoice number").fill(invoiceNo);
  await admin.page.getByLabel("Invoice date").fill("2026-11-29");
  await admin.page.getByLabel(/Invoice total/).fill("4333.00");
  await admin.page.locator('input[name="document"]').setInputFiles(PDF);
  await admin.page.getByRole("button", { name: "Upload invoice" }).click();
  await admin.page.waitForTimeout(3000);
  const docRef = sql(`select "documentRef" from "ResellerInvoice" where number='${invoiceNo}'`);
  check("staff can upload an invoice against an order", docRef.startsWith("DOC-"), docRef);
  check("and the reseller is emailed that it is available", mailed(`Order ${ref}: Invoice ${invoiceNo} is available`));
  await a.page.goto(`${BASE}/partner/invoices`, { waitUntil: "load" });
  check("the reseller sees it under Invoices", (await text(a.page)).includes(invoiceNo));
  const dl = await a.context.request.get(`${BASE}/documents/${docRef}`);
  check("and can download the file", dl.status() === 200 && (dl.headers()["content-type"] ?? "").includes("pdf"));
  const dlOther = await b.context.request.get(`${BASE}/documents/${docRef}`);
  check("another reseller cannot download it", dlOther.status() === 404);
  const dupe = await admin.page.evaluate(() => 0); void dupe;

  // Conversation on the order, both ways, each emailed
  await a.page.goto(`${BASE}/partner/orders/${ref}`, { waitUntil: "load" });
  await a.page.getByLabel("Message").fill("Can you confirm the renewal date?");
  await a.page.getByRole("button", { name: "Send message" }).click();
  await a.page.waitForTimeout(2500);
  check("a reseller can message about an order and gets a confirmation email", sql(`select count(*) from "ResellerOrderMessage" where "authorKind"='reseller'`) === "1" && mailed(`Order ${ref}: We received your message`));
  await admin.page.goto(`${BASE}/admin/reseller-orders/${ref}`, { waitUntil: "load" });
  await admin.page.locator('textarea[name="body"]').fill("Renewal is 29 Nov 2027.");
  await admin.page.getByRole("button", { name: "Send and email" }).click();
  await admin.page.waitForTimeout(2500);
  check("staff reply is stored and emailed", sql(`select count(*) from "ResellerOrderMessage" where "authorKind"='staff'`) === "1" && mailed(`Order ${ref}: A message from TechZoid about your order`));

  // Correcting subscription details emails the reseller
  await admin.page.goto(`${BASE}/admin/reseller-orders/${ref}`, { waitUntil: "load" });
  await admin.page.getByLabel(/Renews on/).last().fill("2027-11-29");
  await admin.page.getByRole("button", { name: "Save and email the reseller" }).click();
  await admin.page.waitForTimeout(2500);
  check("correcting subscription details is emailed", mailed(`Order ${ref}: Subscription details updated`));

  // Exports and reorder
  const csv = await a.context.request.get(`${BASE}/partner/orders/export`);
  const csvText = await csv.text();
  check("a reseller can download their orders as CSV", csv.status() === 200 && csvText.includes(ref) && csvText.includes("PO-VERIFY-1"));
  const csvB = await (await b.context.request.get(`${BASE}/partner/orders/export`)).text();
  check("and it holds only their own", !csvB.includes(ref));
  await a.page.goto(`${BASE}/partner/marketplace?reorder=${ref}`, { waitUntil: "load" });
  check("order-the-same-again prefills the seats", (await a.page.locator(`input[name="seats_${variantId}"]`).inputValue()) === "2");

  // Change request: reduce seats
  await a.page.goto(`${BASE}/partner/orders/${ref}`, { waitUntil: "load" });
  await a.page.getByLabel(/Seats to keep/).fill("1");
  await a.page.getByRole("button", { name: "Send request" }).click();
  await a.page.waitForTimeout(2000);
  check("a reseller can request a seat reduction and gets a confirmation", mailed(`Order ${ref}: We received your change request`) && sql(`select count(*) from "ResellerChangeRequest" c join "ResellerOrder" o on o.id=c."orderId" where o.reference='${ref}' and c.status='OPEN' and c.seats=1`) === "1");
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
  await a.page.goto(`${BASE}/partner/renewals`, { waitUntil: "load" });
  check("the renewal date shows on the renewals page", (await text(a.page)).includes("Contoso Probe"));
  await a.page.goto(`${BASE}/partner/reports`, { waitUntil: "load" });
  check("the sales report lists the customer", (await text(a.page)).includes("Contoso Probe"));

  // Invitations
  const token = `verifytoken${stamp}`;
  const cEmail = `rs_charlie${stamp}@example.test`;
  sql(`insert into "ResellerInvite" (id, "tokenHash", email, "companyName", "tierId", "creditLimitMinor", "expiresAt", "createdByUserId", "createdAt") values ('rsi${stamp}', '${createHmac("sha256", SECRET).update(token).digest("hex")}', '${cEmail}', 'Charlie Resellers ${stamp}', 'rst${stamp}', 5000000, now() + interval '7 days', 'rsa${stamp}', now())`);
  const c = await register("charlie", `Charlie Resellers ${stamp}`, `/partner/join/${token}`);
  await snap(c.page, "ob-9-invite");
  check("registering from an invitation returns to it", c.page.url().includes("/partner/join/"));
  await c.page.getByRole("button", { name: "Accept and start the application" }).click();
  await c.page.waitForURL("**/partner/onboarding", { timeout: 15000 });
  check("accepting it opens a draft with the tier and credit staff chose", sql(`select r.status||'|'||r."tierId"||'|'||r."creditLimitMinor" from "ResellerAccount" r join "Company" c2 on c2.id=r."companyId" where c2.name='Charlie Resellers ${stamp}'`) === `DRAFT|rst${stamp}|5000000`);
  const reuse = await (await browser.newContext()).newPage();
  await reuse.goto(`${BASE}/partner/join/${token}`, { waitUntil: "load" });
  check("an invitation cannot be used twice", (await text(reuse)).includes("not valid"));
  await admin.page.goto(`${BASE}/admin/resellers`, { waitUntil: "load" });
  await snap(admin.page, "ob-10-staff-invite");
  await admin.page.getByLabel("Their email").fill(`rs_dana${stamp}@example.test`);
  await admin.page.getByRole("button", { name: "Send invitation" }).click();
  await admin.page.waitForTimeout(2500);
  check("staff can invite a reseller by email", sql(`select count(*) from "ResellerInvite" where email='rs_dana${stamp}@example.test'`) === "1" && mailed("You are invited to resell Microsoft through TechZoid"));

  // An international reseller: UAE, billed in dirhams, no Indian GST
  const dn = await register("dana", `Dana Resellers ${stamp}`);
  await dn.page.goto(`${BASE}/partner/onboarding`, { waitUntil: "load" });
  await dn.page.locator('select[name="country"]').selectOption("AE");
  await dn.page.getByRole("button", { name: "Continue" }).click();
  await dn.page.getByText("1. Your business").waitFor({ timeout: 10000 });
  check("a UAE applicant is not asked for a PAN", (await dn.page.locator('[name="pan"]').count()) === 0);
  check("and sees the local labels", (await text(dn.page)).includes("Tax Registration Number (TRN)") && (await text(dn.page)).includes("Trade licence number"));
  for (const [k, v] of Object.entries({ ...COMMON, contactName: "Probe Dana", city: "Dubai", postcode: "00000", taxId: "100123456700003", requestedCredit: "50000" })) await setField(dn.page, k, v);
  await dn.page.getByRole("button", { name: "Save your details" }).click();
  await dn.page.getByText(/Saved\. You can leave/).waitFor({ timeout: 10000 });
  const dAcc = sql(`select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name='Dana Resellers ${stamp}'`);
  check("a UAE application starts in dirhams with no Indian GST", sql(`select country||'|'||"billingCurrency"||'|'||"taxMode" from "ResellerAccount" where id='${dAcc}'`) === "AE|AED|ZERO_RATED");
  await snap(dn.page, "ob-11-international");
  await dn.page.locator('input[name="declaration"], input[name="compliance"], input[name="dataConsent"]').evaluateAll((els) => els.forEach((e) => e.click()));
  await dn.page.getByRole("button", { name: "Submit application" }).click();
  await dn.page.getByText(/Before you submit, please add/).waitFor({ timeout: 10000 });
  check("its required documents are the local ones", (await text(dn.page)).includes("Certificate of incorporation") && !(await text(dn.page)).includes("GST registration certificate upload"));
  for (const kind of ["INCORPORATION", "SIGNATORY_ID", "TAX_REGISTRATION"]) {
    await dn.page.locator('select[name="kind"]').selectOption(kind);
    await dn.page.locator('input[name="document"]').setInputFiles(PDF);
    await dn.page.getByRole("button", { name: "Upload", exact: true }).click();
    await dn.page.waitForTimeout(2000);
  }
  await dn.page.reload({ waitUntil: "load" });
  await dn.page.locator('input[name="declaration"], input[name="compliance"], input[name="dataConsent"]').evaluateAll((els) => els.forEach((e) => e.click()));
  await dn.page.getByRole("button", { name: "Submit application" }).click();
  await dn.page.waitForTimeout(2500);
  check("and it can then be submitted", sql(`select status from "ResellerAccount" where id='${dAcc}'`) === "APPLIED");
  await admin.page.goto(`${BASE}/admin/resellers/${dAcc}`, { waitUntil: "load" });
  await snap(admin.page, "ob-12-international-review");
  await admin.page.getByLabel("Pricing tier").selectOption("rst" + stamp);
  await admin.page.getByLabel(/Credit limit/).fill("50000");
  await admin.page.getByRole("button", { name: "Approve" }).click();
  await admin.page.getByText("Saved.").first().waitFor({ timeout: 10000 });
  check("staff approve it in dirhams", sql(`select status||'|'||"billingCurrency" from "ResellerAccount" where id='${dAcc}'`) === "APPROVED|AED");
  check("USD is not offered while it has no rate", sql(`select count(*) from "SiteSettings" where "usdRatePaise" is not null`) !== "0" || !(await admin.page.locator('select[name="billingCurrency"] option[value="USD"]').count()));
  await dn.page.goto(`${BASE}/partner/customers`, { waitUntil: "load" });
  await dn.page.getByLabel("Business name").fill("Gulf Customer");
  await dn.page.getByLabel("Microsoft tenant domain").fill(`gulf${stamp}.onmicrosoft.com`);
  await dn.page.locator('aside select[name="country"]').selectOption("AE");
  await dn.page.getByRole("button", { name: "Add customer" }).click();
  await dn.page.getByText("Customer added").waitFor({ timeout: 10000 });
  await dn.page.goto(`${BASE}/partner/customers`, { waitUntil: "load" });
  await dn.page.getByLabel("Accepted by").fill("Gulf Signatory");
  await dn.page.getByLabel(/has accepted the Microsoft Customer Agreement/).check();
  await dn.page.getByRole("button", { name: "Record acceptance" }).click();
  await dn.page.getByText("Agreement recorded").first().waitFor({ timeout: 10000 });
  await dn.page.goto(`${BASE}/partner/marketplace`, { waitUntil: "load" });
  check("the marketplace is priced in dirhams with no GST wording", (await text(dn.page)).includes("AED") && (await text(dn.page)).includes("no Indian GST"));
  await dn.page.getByLabel("Order for").selectOption({ index: 1 });
  await dn.page.locator(`input[name="seats_${variantId}"]`).fill("2");
  await dn.page.getByRole("button", { name: "Place order" }).click();
  await dn.page.getByText(/Order RSO-[A-Z0-9-]+ placed/).waitFor({ timeout: 15000 });
  const expectedAed = Math.round(Math.round((Number(listPrice) * 100) / 2260) * 0.9);
  const o = sql(`select o.currency||'|'||o."taxMinor"||'|'||o."fxRatePaise"||'|'||l."unitMinor" from "ResellerOrder" o join "ResellerOrderLine" l on l."orderId"=o.id where o."resellerId"='${dAcc}'`);
  check("the order is in dirhams, untaxed, converted at the rate of the day", o === `AED|0|2260|${expectedAed}`, `${o} vs AED|0|2260|${expectedAed}`);
  check("and the ledger is in dirhams", Number(sql(`select sum("amountMinor") from "ResellerLedgerEntry" where "resellerId"='${dAcc}'`)) === expectedAed * 2);
  await dn.page.goto(`${BASE}/partner/orders`, { waitUntil: "load" });
  check("the reseller sees dirhams on their orders", (await text(dn.page)).includes("AED"));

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
    await shot(admin.page, `/admin/reseller-orders/${ref}`, "admin-order-full");
    await shot(a.page, "/partner/onboarding", "partner-onboarding");
    await shot(a.page, `/partner/orders/${ref}`, "partner-order-full");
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
  try { sql(prevAed ? `update "SiteSettings" set "aedRatePaise" = ${prevAed} where id='singleton'` : hadSettings ? `update "SiteSettings" set "aedRatePaise" = null where id='singleton'` : `delete from "SiteSettings" where id='singleton'`); } catch (error) { console.log("cleanup rate:", String(error.message).split("\n")[0]); }
  for (const statement of [
    `delete from "ResellerOrderMessage" where "orderId" in (select o.id from "ResellerOrder" o join "ResellerAccount" r on r.id=o."resellerId" join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerKycDocument" where "accountId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerInvite" where email like 'rs_%${stamp}@example.test'`,
    `delete from "ResellerChangeRequest" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerInvoice" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerLedgerEntry" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerOrder" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerCustomer" where "resellerId" in (select r.id from "ResellerAccount" r join "Company" c on c.id=r."companyId" where c.name like '%Resellers ${stamp}')`,
    `delete from "ResellerAccount" where "companyId" in (select id from "Company" where name like '%Resellers ${stamp}')`,
    `delete from "Document" where "companyId" in (select id from "Company" where name like '%Resellers ${stamp}')`,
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
