import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { priceCoverage } from "@/lib/queries/uae-admin";

describe("UAE admin products and categories", () => {
  it("counts how many options have a UAE price", () => {
    expect(priceCoverage([])).toEqual({ priced: 0, total: 0 });
    expect(priceCoverage([{ uaePrice: { id: "a" } }, { uaePrice: null }, { uaePrice: { id: "b" } }])).toEqual({ priced: 2, total: 3 });
  });

  it("is read-only: it requires UAE staff, never writes the shared catalogue and never reads rupee prices", () => {
    for (const file of [
      "src/app/uae-admin/products/page.tsx",
      "src/app/uae-admin/products/[slug]/page.tsx",
      "src/app/uae-admin/categories/page.tsx",
    ]) {
      const source = readFileSync(file, "utf8");
      expect(source, file).toContain("requireUaeStaff()");
      expect(source, file).not.toMatch(/"use server"|prisma\.(product|category|brand|productVariant)\.(create|update|delete|upsert)|listPriceMinor|salePriceMinor/);
    }
    const queries = readFileSync("src/lib/queries/uae-admin.ts", "utf8");
    expect(queries).not.toMatch(/listPriceMinor|salePriceMinor/);
  });
});
