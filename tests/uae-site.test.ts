import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/region-server", () => ({ getRegion: async () => "AE" }));

import { appUrl } from "@/lib/env";
import { hreflangFor, uaePathFor } from "@/lib/hreflang";
import { stripPrices } from "@/lib/queries/region-prices";
import {
  INDIA_ORIGIN,
  UAE_CONTACT,
  UAE_ENQUIRY_COUNTRIES,
  UAE_ORIGIN,
  bareHost,
  isIndiaOnlyPath,
  isIndiaPost,
  isIndiaToolPath,
  originForRegion,
  regionForHost,
} from "@/lib/region";
import { uaeLinkable } from "@/lib/region";
import { brandHubPath, brandPagePath } from "@/lib/brand-hubs";
import { leadSourceRecord } from "@/lib/lead-source-record";
import { uaeDeep, uaeBody, uaeKeywords, uaePricedText, uaeText } from "@/lib/uae-wording";

describe("the site is chosen by the host", () => {
  it("serves the UAE site on techzoid.ae and the Indian site on everything else", () => {
    expect(regionForHost("techzoid.ae")).toBe("AE");
    expect(regionForHost("www.techzoid.ae")).toBe("AE");
    expect(regionForHost("TECHZOID.AE:443")).toBe("AE");
    expect(regionForHost("techzoidtechnologies.com")).toBe("IN");
    expect(regionForHost("www.techzoidtechnologies.com")).toBe("IN");
    expect(regionForHost("localhost:3000")).toBe("IN");
    expect(regionForHost(null)).toBe("IN");
    expect(regionForHost("techzoid.ae.evil.example")).toBe("IN");
  });

  it("strips the port and lower-cases", () => {
    expect(bareHost("Techzoid.AE:8443")).toBe("techzoid.ae");
  });

  it("gives each site its own origin", () => {
    expect(originForRegion("AE", INDIA_ORIGIN)).toBe(UAE_ORIGIN);
    expect(originForRegion("IN", INDIA_ORIGIN)).toBe(INDIA_ORIGIN);
  });

  it("carries the UAE contact details as given", () => {
    expect(UAE_CONTACT.phoneDisplay).toBe("+971 58 939 7239");
    expect(UAE_CONTACT.email).toBe("abhinav.jain@techzoid.ae");
    expect(UAE_CONTACT.whatsappDigits).toBe("971589397239");
    expect(UAE_CONTACT.crmSource).toBe("techzoid.ae");
    expect(UAE_CONTACT.vatPercent).toBe(5);
    expect([...UAE_ENQUIRY_COUNTRIES]).toEqual(["UAE", "Saudi Arabia", "Oman", "Qatar", "Kuwait", "Bahrain", "Other"]);
  });
});

describe("what the UAE site does not serve", () => {
  it.each([
    "/price-list",
    "/microsoft-365-price-list",
    "/gem-software-supplier",
    "/software-licensing-company-delhi",
    "/software-licensing-company-gurugram",
    "/software-licensing-company-noida",
    "/autodesk-reseller-india",
    "/global",
    "/blog/microsoft-365-business-basic-price-in-india",
  ])("%s is India-only", (path) => {
    expect(isIndiaOnlyPath(path)).toBe(true);
  });

  it.each(["/", "/products", "/products/autocad", "/brands/microsoft", "/services", "/solutions", "/industries", "/about", "/contact", "/careers", "/ae", "/ae/autodesk"])(
    "%s is kept",
    (path) => {
      expect(isIndiaOnlyPath(path)).toBe(false);
    },
  );

  it("sends staff and account tools to the Indian site", () => {
    expect(isIndiaToolPath("/login")).toBe(true);
    expect(isIndiaToolPath("/admin/orders")).toBe(true);
    expect(isIndiaToolPath("/contact")).toBe(false);
  });

  it("recognises a post about India by its title or address", () => {
    expect(isIndiaPost({ slug: "autocad-subscription-price-in-india", title: "AutoCAD" })).toBe(true);
    expect(isIndiaPost({ slug: "x", title: "How to buy genuine licences in India" })).toBe(true);
    expect(isIndiaPost({ slug: "revit-vs-autocad", title: "Revit vs AutoCAD" })).toBe(false);
  });
});

describe("hreflang", () => {
  it("pairs a page that exists on both sites, with absolute addresses", () => {
    const india = appUrl();
    expect(hreflangFor("/products/autocad")).toEqual({
      "en-IN": `${india}/products/autocad`,
      "en-AE": "https://techzoid.ae/products/autocad",
      "x-default": `${india}/products/autocad`,
    });
  });

  it("pairs nothing for a page that exists on one site only", () => {
    expect(hreflangFor("/price-list")).toBeUndefined();
    expect(hreflangFor("/software-licensing-company-delhi")).toBeUndefined();
  });

  it("serves the UAE copy at the unprefixed address", () => {
    expect(uaePathFor("/ae")).toBe("/");
    expect(uaePathFor("/ae/autodesk")).toBe("/autodesk");
    expect(uaePathFor("/products")).toBe("/products");
  });
});

describe("prices on the UAE site", () => {
  it("takes every price out of a catalogue result", () => {
    const product = {
      slug: "x",
      variants: [{ sku: "A", listPriceMinor: 100000, salePriceMinor: 90000, seats: 1 }],
      nested: { unitPriceMinor: 5, mrpMinor: 9 },
    };
    const stripped = stripPrices(product);
    expect(stripped.variants[0]).toEqual({ sku: "A", listPriceMinor: 0, salePriceMinor: null, seats: 1 });
    expect(stripped.nested).toEqual({ unitPriceMinor: 0, mrpMinor: 0 });
    expect(product.variants[0]!.listPriceMinor).toBe(100000);
  });

  it("leaves dates and other values alone", () => {
    const date = new Date();
    expect(stripPrices({ updatedAt: date, name: "n" })).toEqual({ updatedAt: date, name: "n" });
  });
});

describe("UAE wording", () => {
  it("drops what cannot be true there and names no GST, rupee or Indian city", () => {
    const text = uaeText("Buy AutoCAD in India. Price ₹10,000 + GST. Supplied from Delhi. Licences are per user.");
    expect(text).not.toMatch(/GST|₹|Delhi|India/);
    expect(text).toMatch(/UAE/);
  });

  it("changes a price title into a quote title", () => {
    expect(uaeText("AutoCAD Price in India 2026 – Buy Licence | TechZoid")).toBe("AutoCAD in the UAE – Get Quote | TechZoid");
  });

  it("removes India and GST keywords", () => {
    expect(uaeKeywords(["autocad price in india gst", "autocad", "revit india"])).toEqual(["autocad", "revit UAE"]);
  });

  it("cleans a page body, headings included, and keeps its links", () => {
    const body = "## Heading in India\n\nOne GST invoice for all. Second sentence stays.\n\nSee [the guide](/blog/x) for GST details.";
    const cleaned = uaeBody(body);
    expect(cleaned).toContain("## Heading in the UAE");
    expect(cleaned).toContain("Second sentence stays.");
    expect(cleaned).not.toContain("One GST invoice");
    expect(cleaned).toContain("[the guide](/blog/x)");
  });
});

describe("the CRM source", () => {
  it("tags an enquiry from the UAE site with the site", () => {
    const record = leadSourceRecord(undefined, "techzoid.ae");
    expect(record.columns.leadSourceLabel).toBe("techzoid.ae");
    expect(record.lines[0]).toBe("Website: techzoid.ae");
  });

  it("leaves the Indian site's label as it was", () => {
    expect(leadSourceRecord(undefined).columns.leadSourceLabel).toBe(leadSourceRecord(undefined, undefined).columns.leadSourceLabel);
    expect(leadSourceRecord(undefined).lines.join("\n")).not.toContain("techzoid.ae");
  });
});

describe("the UAE copies that are not indexed", () => {
  it("are not named as an alternate by the matching Indian page", () => {
    for (const path of ["/autodesk", "/adobe", "/autocad", "/adobe-creative-cloud-teams"]) {
      expect(hreflangFor(path), path).toBeUndefined();
    }
  });
});

describe("UAE pages written before prices were shown", () => {
  it("replaces every sentence that says there is no price", () => {
    const out = uaePricedText(
      "This section is for buyers in the UAE. UAE pricing is quote-only: we do not publish prices here, because it depends on who is buying and where.",
    );
    expect(out).not.toMatch(/quote-only|do not publish/);
    expect(out).toContain("Prices are shown in dirhams");
    expect(out).toContain("This section is for buyers in the UAE.");
  });

  it("leaves text that says nothing about missing prices alone", () => {
    expect(uaePricedText("We serve GCC customers from the UAE.")).toBe("We serve GCC customers from the UAE.");
  });
});

describe("hreflang on the two home pages", () => {
  it("pairs the home page both ways, pointing en-AE at techzoid.ae and not at /ae", () => {
    const pair = hreflangFor("/");
    expect(pair?.["en-AE"]).toBe("https://techzoid.ae");
    expect(pair?.["en-AE"]).not.toContain("/ae");
    expect(pair?.["en-IN"]).toBe(pair?.["x-default"]);
  });
});

describe("the UAE site only links to pages it has", () => {
  it("drops links to India-only pages", () => {
    for (const href of [
      "/global",
      "/price-list",
      "/microsoft-365-business-plans-and-pricing",
      "/microsoft-365-enterprise-plans-and-pricing",
      "/adobe-plans-and-pricing",
      "/autodesk-plans-and-pricing",
      "/gem-software-supplier",
      "/google-workspace-reseller-india",
      "/microsoft-365-partner-india",
      "/blog/best-cad-software-india",
      "/blog/gst-input-credit-on-software-purchases",
      "/blog/how-government-departments-procure-genuine-software",
      "/blog/microsoft-365-business-basic-vs-standard-vs-premium",
      "/blog/what-a-microsoft-csp-reseller-does-and-how-to-choose-one",
      "/ae",
      "/ae/adobe",
      "/crm",
      "/account/orders",
      "/track-order",
      "/price-list?x=1",
    ]) {
      expect(uaeLinkable(href), href).toBe(false);
    }
  });

  it("keeps links to pages that exist there", () => {
    for (const href of [
      "/",
      "/about",
      "/products/microsoft-365-business-premium",
      "/blog/windows-server-2025-licensing-explained",
      "/enquiry?market=ae",
      "/login",
      "https://techzoidtechnologies.com",
      "mailto:abhinav.jain@techzoid.ae",
      "tel:+971589397239",
      "#faq",
    ]) {
      expect(uaeLinkable(href), href).toBe(true);
    }
  });
});

describe("single-product brands link straight to the product", () => {
  it("never links to the brand page that redirects", () => {
    expect(brandPagePath("minitab")).toBe("/products/minitab");
    expect(brandPagePath("wondershare")).toBe("/products/wondershare-filmora");
    expect(brandPagePath("nitro")).toBe("/products/nitro-pdf-pro");
    expect(brandHubPath("minitab")).toBe("/products/minitab");
    expect(brandHubPath("wondershare")).toBe("/products/wondershare-filmora");
    expect(brandHubPath("nitro")).toBe("/products/nitro-pdf-pro");
    expect(brandHubPath("microsoft")).toBe("/microsoft");
    expect(brandHubPath("sophos")).toBe("/brands/sophos");
  });
});

describe("links inside page content on the UAE site", () => {
  it("drops a card or list entry that links to a page the UAE site does not have", () => {
    const cards = [
      { label: "Zoho CRM", href: "/zoho-crm" },
      { label: "GST input credit", href: "/blog/gst-input-credit-on-software-purchases" },
      { label: "Price list", href: "/price-list" },
      { label: "Contact us", href: "/contact" },
    ];
    expect(uaeDeep(cards).map((card) => card.href)).toEqual(["/zoho-crm", "/contact"]);
  });
});

describe("the quick answers on the UAE money pages", () => {
  it("drop the GST sentence and keep the rest", async () => {
    const { uaeText } = await import("@/lib/uae-wording");
    const out = uaeText("TechZoid quotes with a GST invoice. TechZoid is an Adobe Certified Reseller.", { closer: false });
    expect(out).not.toMatch(/GST/);
    expect(out).toMatch(/Adobe Certified Reseller/);
  });

  it("say UAE where a question says India", async () => {
    const { uaeText } = await import("@/lib/uae-wording");
    expect(uaeText("How much does Revit cost in India?", { closer: false })).not.toMatch(/India/);
  });
});

describe("links to redirects on the UAE site", () => {
  it("point at the page the redirect leads to", async () => {
    const { uaeHref } = await import("@/lib/region");
    expect(uaeHref("/microsoft-365/business-standard")).toBe("/products/microsoft-365-business-standard");
    expect(uaeHref("/microsoft-365/business-premium#faq")).toBe("/products/microsoft-365-business-premium#faq");
    expect(uaeHref("/products/autocad")).toBe("/products/autocad");
  });
});
