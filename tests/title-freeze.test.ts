import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Titles and headings of the five pages that lost search clicks in December 2026 are frozen until 26 January 2027, so the
 * effect of the body-copy work can be measured (see docs/seo/title-freeze.md). After that date this stops checking.
 */
const FROZEN_UNTIL = new Date("2027-01-26T00:00:00Z");

const FROZEN: Array<{ file: string; needle: string }> = [
  // /products/windows-11-pro-upgrade: the 10 December title, and the heading as it was.
  { file: "content/seo/product-windows-11-pro-upgrade.json", needle: '"seoTitle": "Windows 11 Pro Licence Price in India | TechZoid"' },
  { file: "content/seo/product-windows-11-pro-upgrade.json", needle: '"h1": "Windows 11 Pro price in India: licence for business PCs"' },
  { file: "src/lib/content/easy-search-seo.ts", needle: 'title: "Windows 11 Pro Licence Price in India | TechZoid"' },
  // /products/microsoft-office-ltsc-professional-plus-2024 and -standard-2024
  { file: "src/app/products/[slug]/page.tsx", needle: '"microsoft-office-ltsc-professional-plus-2024": "Office LTSC Pro Plus 2024"' },
  { file: "src/app/products/[slug]/page.tsx", needle: '"microsoft-office-ltsc-standard-2024": "Office LTSC Standard 2024"' },
  { file: "src/lib/content/easy-search-seo.ts", needle: 'h1: "Office LTSC Professional Plus 2024 price in India"' },
  { file: "content/seo/product-microsoft-office-ltsc-professional-plus-2024.json", needle: '"h1": "Office LTSC Professional Plus 2024"' },
  // /blog/autocad-subscription-price-in-india
  { file: "src/lib/content/blog-snippets.ts", needle: 'titles: ([a]) => [`AutoCAD Price in India: ${a!.amount}/yr + GST | TechZoid`, "AutoCAD Price in India: Subscription Price | TechZoid", "AutoCAD Price in India | TechZoid"]' },
  { file: "prisma/content-migrations/2026-12-page-one-push.ts", needle: '"autocad-subscription-price-in-india": "AutoCAD Price in India: Subscription Price and Plans Explained"' },
  // /price-list
  { file: "src/app/price-list/page.tsx", needle: 'title: "Software Price List India — Microsoft, Adobe, Autodesk and More"' },
];

describe.skipIf(Date.now() >= FROZEN_UNTIL.getTime())("title and heading freeze (until 26 January 2027)", () => {
  for (const { file, needle } of FROZEN) {
    it(`${file} keeps ${needle.slice(0, 60)}…`, () => {
      expect(readFileSync(file, "utf8")).toContain(needle);
    });
  }
});
