import { describe, expect, it } from "vitest";
import { lookup } from "geoip-country";

import { currencyForVisitor, defaultCurrencyForCountry } from "@/lib/visitor-currency";

const rates = { USD: 8_300, AED: 2_260 };
const browser = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36";
const pick = (country: string | null, requested?: string, userAgent: string | null = browser, r = rates) =>
  currencyForVisitor({ country, userAgent, requested, rates: r });

describe("currency by visitor country", () => {
  it("India reads rupees to begin with, and can still switch", () => {
    expect(pick("IN").currency).toBe("INR");
    const chosen = pick("IN", "USD");
    expect(chosen.currency).toBe("USD");
    expect(chosen.options.map((option) => option.code)).toEqual(["INR", "USD", "AED"]);
  });
  it("the UAE reads dirhams, everywhere else dollars", () => {
    expect(pick("AE").currency).toBe("AED");
    expect(pick("US").currency).toBe("USD");
    expect(pick("GB").currency).toBe("USD");
  });
  it("a choice made outside India is kept", () => {
    expect(pick("AE", "USD").currency).toBe("USD");
    expect(pick("US", "INR").currency).toBe("INR");
  });
  it("an unknown country reads rupees", () => {
    expect(pick(null).currency).toBe("INR");
  });
  it("search engines and scripts always read rupees by default", () => {
    expect(pick("US", undefined, "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)").currency).toBe("INR");
    expect(pick("US", undefined, "price-check").currency).toBe("INR");
    expect(pick("US", undefined, null).currency).toBe("INR");
  });
  it("a currency with no rate falls back to rupees", () => {
    expect(defaultCurrencyForCountry("US", { USD: null, AED: 2_260 })).toBe("INR");
    expect(defaultCurrencyForCountry("AE", { USD: 8_300, AED: null })).toBe("INR");
  });
  it("the address database tells the three apart", () => {
    expect(lookup("8.8.8.8")?.country).toBe("US");
    expect(lookup("5.30.0.1")?.country).toBe("AE");
    expect(lookup("49.36.0.1")?.country).toBe("IN");
    expect(lookup("10.0.0.1")).toBeNull();
  });
});
