import { describe, expect, it } from "vitest";

import { contentMigrations } from "../prisma/content-migrations";
import { UNIT_SELL_PRODUCTS } from "../prisma/content-migrations/microsoft-unit-sell-list.generated";
import { isHeldBackFromSearch } from "@/lib/content/index-readiness";

describe("Microsoft products from the supplied price file", () => {
  const variants = UNIT_SELL_PRODUCTS.flatMap((product) => product.variants);

  it("is registered as a content migration", () => {
    expect(contentMigrations.some((migration) => migration.id === "2026-12-microsoft-unit-sell-list")).toBe(true);
  });

  it("has unique addresses and SKUs", () => {
    expect(new Set(UNIT_SELL_PRODUCTS.map((p) => p.slug)).size).toBe(UNIT_SELL_PRODUCTS.length);
    expect(new Set(variants.map((v) => v.sku)).size).toBe(variants.length);
  });

  it("uses the file's Unit Sell Price exactly, in paise", () => {
    const byName = new Map(UNIT_SELL_PRODUCTS.map((p) => [p.name, p]));
    expect(byName.get("Advanced Communications")?.variants[0]?.listPriceMinor).toBe(960000);
    expect(byName.get("Visio Plan 1")?.variants[0]?.listPriceMinor).toBe(398400);
    expect(byName.get("Cross-tenant user data migration")?.variants[0]?.listPriceMinor).toBe(100800);
  });

  it("never stores a price the catalogue cannot hold, and lists no free item", () => {
    for (const variant of variants) {
      expect(variant.listPriceMinor).toBeLessThanOrEqual(2_147_483_647);
    }
    expect(UNIT_SELL_PRODUCTS.some((p) => p.name === "Business Apps (free)")).toBe(false);
  });

  it("states no feature claims, only the licence term and GST position", () => {
    for (const product of UNIT_SELL_PRODUCTS) {
      expect(product.description).toContain("Licence terms, entitlements and support are set by Microsoft");
    }
  });

  it("keeps the new template pages out of search", () => {
    const heldBack = UNIT_SELL_PRODUCTS.filter((p) => isHeldBackFromSearch(p.slug));
    expect(heldBack.length).toBeGreaterThan(300);
  });
});

describe("Moving existing Microsoft prices to the supplied file", () => {
  it("is registered after the migration that lists the missing products", () => {
    const ids = contentMigrations.map((migration) => migration.id);
    expect(ids.indexOf("2026-12-microsoft-unit-sell-prices")).toBeGreaterThan(ids.indexOf("2026-12-microsoft-unit-sell-list"));
  });
});
