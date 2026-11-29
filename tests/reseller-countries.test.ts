import { describe, expect, it } from "vitest";
import { requiredDocuments, suggestedCurrency, suggestedTaxMode, taxIdLabel, isIndia } from "@/lib/reseller/countries";

describe("country rules", () => {
  it("India: GST and PAN documents, rupees, Indian GST", () => {
    expect(requiredDocuments("IN", true)).toEqual(["GST_CERTIFICATE", "PAN"]);
    expect(suggestedCurrency("IN")).toBe("INR");
    expect(suggestedTaxMode("IN")).toBe("INDIAN_GST");
    expect(taxIdLabel("IN")).toBe("GSTIN");
  });
  it("elsewhere: registration and signatory ID, plus a tax certificate when a tax ID is given", () => {
    expect(requiredDocuments("AE", false)).toEqual(["INCORPORATION", "SIGNATORY_ID"]);
    expect(requiredDocuments("AE", true)).toContain("TAX_REGISTRATION");
  });
  it("Gulf states start in dirhams, others in dollars, both zero-rated", () => {
    expect(suggestedCurrency("SA")).toBe("AED");
    expect(suggestedCurrency("GB")).toBe("USD");
    expect(suggestedTaxMode("GB")).toBe("ZERO_RATED");
  });
  it("treats a missing country as India", () => expect(isIndia(undefined)).toBe(true));
});
