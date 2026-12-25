import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

import {
  INTERNATIONAL_FEE_LABEL,
  INTERNATIONAL_FEE_PERCENT,
  isOverseasCountry,
  overseasCurrencyFor,
  overseasTotals,
  overseasUnitPriceMinor,
} from "@/lib/international-checkout";
import { createCheckoutSession } from "@/lib/payments/stripe";
import { internationalOrderSchema } from "@/lib/validation";
import { overseasCountries } from "@/lib/countries";

// Paise per unit: 1 USD = Rs 85.00, 1 AED = Rs 23.00.
const rates = { USD: 8500, AED: 2300 };

describe("the 10% international payment processing fee", () => {
  it("is ten percent, named for what it is", () => {
    expect(INTERNATIONAL_FEE_PERCENT).toBe(10);
    expect(INTERNATIONAL_FEE_LABEL).toBe("International payment processing fee");
    expect(INTERNATIONAL_FEE_LABEL.toLowerCase()).not.toContain("stripe");
  });

  it("is added to the goods total, with no tax between them", () => {
    expect(overseasTotals([10_000])).toEqual({ subtotalMinor: 10_000, feeMinor: 1_000, totalMinor: 11_000 });
    expect(overseasTotals([4_000, 6_000])).toEqual({ subtotalMinor: 10_000, feeMinor: 1_000, totalMinor: 11_000 });
  });

  it("rounds half-up to the minor unit and always totals goods plus fee", () => {
    const t = overseasTotals([1_005]);
    expect(t.feeMinor).toBe(101); // 100.5 -> 101
    expect(t.totalMinor).toBe(t.subtotalMinor + t.feeMinor);
    for (const n of [1, 7, 99, 12_345, 987_654]) {
      const x = overseasTotals([n]);
      expect(x.totalMinor).toBe(n + x.feeMinor);
    }
  });
});

describe("overseas pricing", () => {
  it("converts the rupee price with the administrator's rate, with no GST added", () => {
    // Rs 8,500.00 = 850,000 paise = 100.00 USD.
    expect(overseasUnitPriceMinor(850_000, "USD", rates)).toBe(10_000);
    // Rs 2,300.00 = 100.00 AED.
    expect(overseasUnitPriceMinor(230_000, "AED", rates)).toBe(10_000);
  });

  it("offers no currency that has no rate", () => {
    expect(overseasUnitPriceMinor(850_000, "USD", { USD: null, AED: 2300 })).toBeNull();
    expect(overseasCurrencyFor("USD", { USD: null, AED: null })).toBeNull();
  });

  it("uses the buyer's currency when priced, else dollars, else dirhams", () => {
    expect(overseasCurrencyFor("AED", rates)).toBe("AED");
    expect(overseasCurrencyFor("INR", rates)).toBe("USD");
    expect(overseasCurrencyFor(undefined, { USD: null, AED: 2300 })).toBe("AED");
  });

  it("is never for India", () => {
    expect(isOverseasCountry("IN")).toBe(false);
    expect(isOverseasCountry("US")).toBe(true);
    expect(isOverseasCountry("usa")).toBe(false);
    expect(overseasCountries().some((c) => c.code === "IN")).toBe(false);
    expect(overseasCountries().find((c) => c.code === "AE")?.name).toBe("United Arab Emirates");
  });
});

describe("the request", () => {
  const base = {
    sku: "MS-1",
    quantity: 2,
    contactName: "Ann Lee",
    companyName: "Lee Ltd",
    contactEmail: "ann@lee.example",
    contactPhone: "+1 202 555 0100",
    country: "us",
  };
  it("accepts an overseas buyer and upper-cases the country", () => {
    const parsed = internationalOrderSchema.safeParse(base);
    expect(parsed.success && parsed.data.country).toBe("US");
  });
  it("refuses India, a missing country, and carries no price field", () => {
    expect(internationalOrderSchema.safeParse({ ...base, country: "IN" }).success).toBe(false);
    expect(internationalOrderSchema.safeParse({ ...base, country: "" }).success).toBe(false);
    const parsed = internationalOrderSchema.safeParse({ ...base, totalMinor: 1, feeMinor: 0 });
    expect(parsed.success && "totalMinor" in parsed.data).toBe(false);
  });
});

describe("the Stripe session", () => {
  afterEach(() => vi.unstubAllGlobals());
  const config = { mode: "TEST" as const, secretKey: "sk_test_abcdefghijklmnop", webhookSecret: null };

  it("itemises the fee as its own line and charges the unchanged total", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "cs_test_1", url: "https://checkout.stripe.com/c/pay/cs_test_1", amount_total: 11_000, currency: "usd" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const result = await createCheckoutSession(config, {
      amountMinor: 11_000,
      currency: "USD",
      receipt: "ORD-2026-ABC123",
      productName: "Order ORD-2026-ABC123",
      successUrl: "https://example.test/buy/confirmed",
      cancelUrl: "https://example.test/buy/confirmed",
      fee: { amountMinor: 1_000, label: INTERNATIONAL_FEE_LABEL },
    });
    expect(result.ok).toBe(true);
    const body = decodeURIComponent(String(fetchMock.mock.calls[0]?.[1]?.body)).replace(/\+/g, " ");
    expect(body).toContain("line_items[0][price_data][unit_amount]=10000");
    expect(body).toContain("line_items[1][price_data][unit_amount]=1000");
    expect(body).toContain(`line_items[1][price_data][product_data][name]=${INTERNATIONAL_FEE_LABEL}`);
    expect(body).toContain("line_items[0][price_data][currency]=usd");
  });

  it("without a fee sends one line, as before", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "cs_test_2", url: "https://x", amount_total: 5_000, currency: "inr" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await createCheckoutSession(config, { amountMinor: 5_000, currency: "INR", receipt: "R", productName: "P", successUrl: "https://s", cancelUrl: "https://c" });
    expect(String(fetchMock.mock.calls[0]?.[1]?.body)).not.toContain("line_items%5B1%5D");
  });
});

describe("the migration and the order code", () => {
  it("adds the fee and country columns with safe defaults", () => {
    const sql = readFileSync("prisma/migrations/20261225100000_order_international_fee/migration.sql", "utf8");
    expect(sql).toMatch(/"feeMinor" INTEGER NOT NULL DEFAULT 0/);
    expect(sql).toMatch(/"country" TEXT/);
  });
  it("writes no Indian GST and records the fee on the order", () => {
    const src = readFileSync("src/lib/international-order.ts", "utf8");
    expect(src).toMatch(/taxMinor: 0/);
    expect(src).toMatch(/gstRatePercent: 0/);
    expect(src).toMatch(/feeMinor: totals\.feeMinor/);
    // Priced from the catalogue and the rate: no request or validated body is imported here.
    expect(src).not.toMatch(/from "@\/lib\/validation"|from "@\/lib\/http/);
  });
});

describe("who is offered card checkout", () => {
  it("is never a visitor reading prices in rupees", () => {
    expect(readFileSync("src/components/catalogue/variant-selector.tsx", "utf8")).toMatch(/overseasCheckout && !statesTaxSeparately\(display\)/);
    expect(readFileSync("src/components/marketing/product-card.tsx", "utf8")).toMatch(/overseasAvailable && !statesTaxSeparately\(display\)/);
    expect(readFileSync("src/app/buy/international/page.tsx", "utf8")).toMatch(/displayCurrency === "INR"\) redirect\(/);
  });
});
