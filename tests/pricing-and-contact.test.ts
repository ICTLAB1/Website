import { describe, expect, it } from "vitest";

import { eventsFor, kindOf } from "@/components/analytics/click-tracker";
import {
  PRICE_DISCLAIMER_BODY,
  PRICE_DISCLAIMER_CTA,
  PRICE_DISCLAIMER_LEAD,
  PRICE_DISCLAIMER_TEXT,
} from "@/components/pricing/price-disclaimer";
import {
  currencySwitcherApplies,
  isProductPath,
  productNameFor,
  telHref,
  whatsappHref,
  whatsappNumber,
} from "@/lib/product-context";
import { annualPriceParts, annualPriceText, seatUnit } from "@/lib/price-display";
import { matchProductOption } from "@/lib/quote-preselect";
import { formatIndianPhone } from "@/lib/phone-format";

describe("the price wording", () => {
  it("is one sentence in two parts, with the monthly figure computed", () => {
    expect(annualPriceText(2_040_00)).toBe("₹2,040 /user/year (≈ ₹170/month) + GST");
    expect(annualPriceParts(10_320_00)).toEqual({ amount: "₹10,320", rest: "/user/year (≈ ₹860/month) + GST" });
  });
  it("says seat for Autodesk and Adobe, user for the rest", () => {
    expect(seatUnit("autodesk")).toBe("seat");
    expect(seatUnit("adobe")).toBe("seat");
    expect(seatUnit("microsoft")).toBe("user");
    expect(annualPriceText(1_41_250_00, "INR", "seat")).toBe("₹1,41,250 /seat/year (≈ ₹11,771/month) + GST");
  });
});

describe("the disclaimer", () => {
  it("is exactly the approved text", () => {
    expect(PRICE_DISCLAIMER_LEAD).toBe("Indicative prices.");
    expect(PRICE_DISCLAIMER_BODY).toBe(
      "The prices shown are approximate list prices, excluding GST. Your final price may differ based on the number of licences, licence term, any current offers, and price changes by Microsoft, Adobe or Autodesk.",
    );
    expect(PRICE_DISCLAIMER_CTA).toBe("Get a written quote for your exact requirement — usually within one working day.");
    expect(PRICE_DISCLAIMER_TEXT).not.toMatch(/tentative/i);
  });
});

describe("product pages", () => {
  it("knows which pages are about something to buy", () => {
    for (const path of ["/microsoft-365", "/windows-server", "/adobe", "/autocad", "/microsoft-365/business-premium", "/products/autocad", "/microsoft-365-business-plans-and-pricing"]) {
      expect(isProductPath(path), path).toBe(true);
    }
    for (const path of ["/", "/contact", "/about", "/careers", "/login", "/account/quotes", "/blog/x"]) {
      expect(isProductPath(path), path).toBe(false);
    }
  });
  it("names the product from the address", () => {
    expect(productNameFor("/autocad")).toBe("AutoCAD");
    for (const page of ["/enquiry", "/cart", "/about", "/contact", "/account/orders", "/track-order"]) {
      expect(productNameFor(page)).toBe("your products");
    }
    expect(productNameFor("/windows-server")).toBe("Windows Server");
    expect(productNameFor("/microsoft-365")).toBe("Microsoft 365");
    expect(productNameFor("/products/microsoft-365-business-basic")).toBe("Microsoft 365 Business Basic");
    expect(productNameFor("/microsoft-365/business-premium")).toBe("Microsoft 365 Business Premium");
  });
  it("offers the currency selector on every page", () => {
    expect(currencySwitcherApplies("/microsoft-365")).toBe(true);
    expect(currencySwitcherApplies("/autocad")).toBe(true);
    expect(currencySwitcherApplies("/adobe")).toBe(true);
    expect(currencySwitcherApplies("/products/autocad")).toBe(true);
    expect(currencySwitcherApplies("/products")).toBe(true);
    expect(currencySwitcherApplies("/")).toBe(true);
  });
});

describe("call and WhatsApp links", () => {
  it("builds a tap-to-call and a pre-filled WhatsApp link from the sales number", () => {
    expect(telHref("+91 9711492098")).toBe("tel:+919711492098");
    expect(whatsappNumber("+91 9711492098")).toBe("919711492098");
    expect(whatsappNumber("97114 92098")).toBe("919711492098");
    const href = whatsappHref("+91 9711492098", "AutoCAD")!;
    expect(href.startsWith("https://wa.me/919711492098?text=")).toBe(true);
    expect(decodeURIComponent(href.split("text=")[1]!)).toBe("Hi TechZoid, I'd like a quote for AutoCAD");
  });
  it("gives nothing for a number it cannot use", () => {
    expect(telHref(null)).toBeNull();
    expect(whatsappHref("abc", "X")).toBeNull();
    const from = whatsappHref("+91 9711492098", "AutoCAD", "/products/autocad?utm_source=x#a")!;
    expect(decodeURIComponent(from.split("text=")[1]!)).toBe(
      "Hi TechZoid, I'd like a quote for AutoCAD (from techzoidtechnologies.com/products/autocad)",
    );
  });
  it("counts every phone and WhatsApp link, and nothing else", () => {
    expect(kindOf("tel:+919711492098")).toBe("click_to_call");
    expect(kindOf("https://wa.me/919711492098?text=Hi")).toBe("click_whatsapp");
    expect(kindOf("https://api.whatsapp.com/send?phone=1")).toBe("click_whatsapp");
    expect(kindOf("whatsapp://send?phone=1")).toBe("click_whatsapp");
    expect(kindOf("/contact")).toBeNull();
    expect(kindOf("mailto:a@b.c")).toBeNull();
    expect(eventsFor("tel:+919711492098")).toEqual(["click_to_call", "phone_click"]);
    expect(eventsFor("https://wa.me/1?text=Hi")).toEqual(["click_whatsapp", "whatsapp_click"]);
    expect(eventsFor("mailto:a@b.c")).toEqual(["email_click"]);
    expect(eventsFor("#quote")).toEqual(["quote_cta_click"]);
    expect(eventsFor("/enquiry")).toEqual(["quote_cta_click"]);
    expect(eventsFor("/get-a-quote/bulk?x=1")).toEqual(["quote_cta_click"]);
    expect(eventsFor("/contact")).toEqual([]);
    expect(eventsFor("/contact", true)).toEqual(["quote_cta_click"]);
    expect(kindOf("#quote")).toBeNull();
  });
});

describe("choosing the product in the form", () => {
  const options = ["Microsoft 365 Business Basic", "Microsoft 365 Business Standard", "AutoCAD", "AutoCAD LT", "Other / not sure yet"];
  it("matches an option exactly, or by its unambiguous name", () => {
    expect(matchProductOption(options, "AutoCAD")).toBe("AutoCAD");
    expect(matchProductOption(options, "autocad lt")).toBe("AutoCAD LT");
    expect(matchProductOption(options, "Microsoft 365 Business Basic")).toBe("Microsoft 365 Business Basic");
  });
  it("never invents an option", () => {
    expect(matchProductOption(options, "Photoshop")).toBeNull();
    expect(matchProductOption(options, "")).toBeNull();
    expect(matchProductOption(options, null)).toBeNull();
  });
});

describe("phone numbers", () => {
  it("accepts Indian numbers with or without +91 and spaces", () => {
    for (const typed of ["9711492098", "97114 92098", "+91 97114 92098", "+919711492098", "91-9711492098"]) {
      expect(formatIndianPhone(typed), typed).toBe("+91 9711492098");
    }
  });
});
