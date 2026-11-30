import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

import { suppressFestiveGreeting } from "./lib/festive.mjs";

/**
 * Lead source on a real enquiry: first visit organic Google, then a Google Ads
 * click, then the form three pages later. The stored row and the sales email must
 * both say Google Ads with the readable campaign name and mention the first visit.
 *
 * Needs a server on BASE, a mail sink writing to MAIL_LOG, and PGDB.
 */
const BASE = process.env.BASE ?? "http://localhost:3100";
const MAIL_LOG = process.env.MAIL_LOG ?? "/tmp/mail.log";
const scratch = `/tmp/verify-lead-source-${process.pid}.sql`;
const sql = (statement) => {
  writeFileSync(scratch, statement);
  return execFileSync("su", ["postgres", "-c", `psql -tA -d ${process.env.PGDB ?? "tzcamp"} -f ${scratch}`], { encoding: "utf8" }).trim();
};
let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`  ${ok ? "✓" : "✗"} ${name}${ok || !detail ? "" : ` — ${detail}`}`);
  if (!ok) failures += 1;
};

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
await suppressFestiveGreeting(page);

await page.goto(`${BASE}/`, { referer: "https://www.google.com/", waitUntil: "networkidle" });
await page.goto(`${BASE}/?utm_source=google&utm_medium=cpc&utm_campaign=24179192156&utm_term=test&gclid=TESTCLICK`, { waitUntil: "networkidle" });
// An internal page view with no tags must not replace the campaign.
await page.goto(`${BASE}/microsoft-365`, { referer: `${BASE}/`, waitUntil: "networkidle" });

const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem("techzoid.attribution.v2") ?? "{}"));
check("first touch is the organic Google visit", stored.first?.referrer === "www.google.com", JSON.stringify(stored.first));
check("last touch is still the ad click after an internal page", stored.last?.utm_campaign === "24179192156", JSON.stringify(stored.last));
check("the ad click's landing page is kept", stored.last?.landing === "/", JSON.stringify(stored.last));

const email = `lead-source-${Date.now()}@acme-test.example`;
await page.locator('#quote input[name="companyName"]').fill("TEST – ignore");
await page.locator('#quote input[name="contactName"]').fill("Asha Test");
await page.locator('#quote input[name="contactEmail"]').fill(email);
await page.locator('#quote input[name="contactPhone"]').fill("9876543210");
await page.locator('#quote select[name="lines.0.description"]').selectOption({ index: 1 });
await page.locator('#quote input[name="contactDesignation"]').fill("Head of IT");
await page.locator('#quote input[name="lines.0.quantity"]').fill("3");
await page.getByRole("button", { name: "Request a quotation" }).click();
await page.getByText("we have your enquiry", { exact: false }).waitFor({ timeout: 10000 }).catch(() => {});
await new Promise((resolve) => setTimeout(resolve, 2500));

const row = sql(`select "leadSourceLabel","utmSource","utmMedium","utmCampaign","utmTerm","gclid","landingPage",coalesce("firstTouchJson"->>'referrer','') from "Enquiry" where "contactEmail"='${email}';`);
check("stored with the readable label and tags", row === "Google Ads – IN | Search | Licensing|google|cpc|24179192156|test|TESTCLICK|/|www.google.com", row);

const mail = readFileSync(MAIL_LOG, "utf8").replace(/=\r?\n/g, "").replace(/=E2=80=93/g, "–");
const internal = mail.split("=====").filter((m) => m.includes("Lead source:")).at(-1);
check("the sales email carries the lead source under the reference", /(?:Enquiry|Requirement) reference: ENQ-[^\r\n]+\r?\nLead source: Google Ads – IN \| Search \| Licensing\r?\nKeyword: test\r?\nLanding page: \/\r?\nFirst visit: Google search \(organic\), /.test(internal ?? ""), (internal ?? "").slice(0, 600));

await browser.close();
console.log(failures === 0 ? "\nall passed" : `\n${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
