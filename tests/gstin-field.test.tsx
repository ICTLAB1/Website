import { describe, expect, it, vi } from "vitest";

// Rendering the box needs the server action to exist, not to run.
vi.mock("@/app/gstin/actions", () => ({ checkGstin: vi.fn() }));

describe("the GSTIN box on the forms", () => {
  it("renders an ordinary, submittable gstin input that is upper-cased", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { GstinField } = await import("@/components/enquiry/gstin-field");
    const html = renderToStaticMarkup(
      createElement(GstinField, { defaultValue: "07aaict5606j1z4" }),
    );
    expect(html).toContain('name="gstin"');
    expect(html).toContain('value="07AAICT5606J1Z4"');
    expect(html).toContain("State: Delhi");
    expect(html).toContain("PAN: AAICT5606J");
    // The registry details appear only after a lookup has answered.
    expect(html).not.toContain("gstinAddress");
  });

  it("flags a mistyped number as soon as it is on the page", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { GstinField } = await import("@/components/enquiry/gstin-field");
    const html = renderToStaticMarkup(
      createElement(GstinField, { defaultValue: "07AAICT5606J1Z5" }),
    );
    expect(html).toContain("does not pass its own check");
  });

  it("gives the partner portal's add-customer form the checking box for India and the plain box elsewhere", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { CustomerTaxId } = await import("@/components/partner/customer-tax-id");
    const india = renderToStaticMarkup(createElement(CustomerTaxId, { defaultCountry: "IN" }));
    expect(india).toContain('name="gstin"');
    expect(india).toContain("GSTIN");
    const abroad = renderToStaticMarkup(createElement(CustomerTaxId, { defaultCountry: "AE" }));
    expect(abroad).toContain('name="gstin"');
    expect(abroad).toContain("VAT or tax number");
  });
});
