import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/display-currency", () => ({ getDisplayCurrency: async () => { throw new Error("outside a request"); } }));

import { renderForeign, withoutTaxWording } from "@/lib/price-tokens";

const quotes = new Map([["x", { exGstMinor: 1_000_000, gstRate: 18, annual: true, unit: "user" as const }]]);
const foreign = { currency: "AED" as const, rates: { USD: 8_300, AED: 2_260 } };
// Intl writes a no-break space between the code and the figure.
const render = (text: string) => renderForeign(withoutTaxWording(text), quotes, foreign).replace(/\u00a0/g, " ");
// 10,000 rupees + 18% GST = 11,800 rupees; at 22.60 rupees to the dirham that is AED 522.12
const FIGURE = "AED 522.12";

describe("price copy read in another currency", () => {
  it.each([
    ["{{price:x}} per user per year excluding GST, or {{gst:x}} including 18% GST.", `${FIGURE} per user per year.`],
    ["It costs {{price:x}} excluding GST, or {{gst:x}} with 18% GST.", `It costs ${FIGURE}.`],
    ["{{price:x}} per user per year excluding GST, which is {{gst:x}} including 18% GST", `${FIGURE} per user per year`],
    ["Plans start at {{price:x}} excl. GST for one year.", `Plans start at ${FIGURE} for one year.`],
    ["Basic is {{gst:x}} including 18% GST per year.", `Basic is ${FIGURE} per year.`],
    ["{{annual:x}} in India, excluding GST, or {{gst:x}} per year including 18% GST", `${FIGURE} in India`],
  ])("%s", (source, expected) => {
    const text = render(source);
    expect(text).toBe(expected);
    expect(text).not.toMatch(/GST|excl|incl/i);
    expect(text).not.toContain("₹");
  });

  it("drops the with-GST row and the with-GST column of a table, and keeps one figure", () => {
    const rows = render("| Plan | A |\n|---|---|\n| Price per user per year, excl. GST | {{price:x}} |\n| Price per user per year, incl. 18% GST | {{gst:x}} |\n");
    expect(rows).toContain(`| Price per user per year | ${FIGURE} |`);
    expect(rows).not.toMatch(/GST|incl/i);
    const columns = render("| {{price:x}} | {{gst:x}} |");
    expect(columns).toBe(`| ${FIGURE} |`);
  });

  it("says price on request for a product with no price", () => {
    expect(renderForeign("{{price:nothing}}", quotes, foreign)).toBe("price on request");
  });
});
