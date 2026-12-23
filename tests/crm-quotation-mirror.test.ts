import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => ({
  crmQuotation: { findUnique: vi.fn(), update: vi.fn(), upsert: vi.fn() },
  enquiry: { findUnique: vi.fn() },
  user: { findUnique: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ prisma: db }));

import { mirrorQuotation, quotationPayloadSchema, toMinor } from "@/lib/crm/quotation-mirror";

const payload = (over: Record<string, unknown> = {}) =>
  quotationPayloadSchema.parse({
    crmQuoteId: "q-1",
    dealId: "ENQ-2026-ABC123",
    updatedAt: 2_000,
    customer: { email: "Asha@Acme.example", company: "Acme" },
    quotation: {
      number: "TZ/QT/2627/0117",
      status: "Sent",
      date: "2026-12-01",
      currency: "INR",
      items: [{ desc: "Laptop", qty: 10, rate: 50000, disc: 10, gst: 18 }],
    },
    totals: { taxable: 450000, tax: 81000, grand: 531000 },
    ...over,
  });

beforeEach(() => {
  vi.clearAllMocks();
  db.crmQuotation.findUnique.mockResolvedValue(null);
  db.enquiry.findUnique.mockResolvedValue({ id: "enq-1", userId: "user-1", companyId: "co-1" });
  db.user.findUnique.mockResolvedValue(null);
});

describe("money", () => {
  it("is whole minor units without float drift", () => {
    expect(toMinor(531000)).toBe(53_100_000);
    expect(toMinor(1234.565)).toBe(123_457);
    expect(toMinor(undefined)).toBe(0);
  });
});

describe("mirroring a quotation", () => {
  it("stores it against the enquiry's own user and company", async () => {
    expect(await mirrorQuotation(payload())).toBe("stored");
    const { create } = db.crmQuotation.upsert.mock.calls[0]![0];
    expect(create).toMatchObject({
      crmQuoteId: "q-1",
      number: "TZ/QT/2627/0117",
      status: "Sent",
      enquiryId: "enq-1",
      userId: "user-1",
      companyId: "co-1",
      totalMinor: 53_100_000n,
      customerEmail: "asha@acme.example",
    });
  });

  it("an older delivery never replaces a newer one", async () => {
    db.crmQuotation.findUnique.mockResolvedValue({ id: "x", crmUpdatedAt: new Date(5_000) });
    expect(await mirrorQuotation(payload({ updatedAt: 2_000 }))).toBe("stale");
    expect(db.crmQuotation.upsert).not.toHaveBeenCalled();
  });

  it("links by e-mail only to a verified account", async () => {
    db.enquiry.findUnique.mockResolvedValue(null);
    db.user.findUnique.mockResolvedValue({ id: "user-9", emailVerified: null });
    await mirrorQuotation(payload({ dealId: null }));
    expect(db.crmQuotation.upsert.mock.calls[0]![0].create.userId).toBeNull();

    db.user.findUnique.mockResolvedValue({ id: "user-9", emailVerified: new Date() });
    await mirrorQuotation(payload({ dealId: null }));
    expect(db.crmQuotation.upsert.mock.calls[1]![0].create.userId).toBe("user-9");
  });

  it("withdraws a quotation that was taken back, and ignores one never seen", async () => {
    expect(await mirrorQuotation(payload({ withdrawn: true, quotation: undefined }))).toBe("ignored");
    db.crmQuotation.findUnique.mockResolvedValue({ id: "x", crmUpdatedAt: new Date(1_000) });
    expect(await mirrorQuotation(payload({ withdrawn: true, quotation: undefined }))).toBe("withdrawn");
    expect(db.crmQuotation.update.mock.calls[0]![0].data.withdrawnAt).toBeInstanceOf(Date);
  });
});

describe("the payload is bounded", () => {
  it("refuses an unbounded line list and unknown shapes", () => {
    const lines = Array.from({ length: 301 }, () => ({ desc: "x" }));
    expect(quotationPayloadSchema.safeParse({ crmQuoteId: "q", updatedAt: 1, quotation: { number: "n", status: "Sent", items: lines } }).success).toBe(false);
    expect(quotationPayloadSchema.safeParse({ nonsense: true }).success).toBe(false);
  });
});

describe("where the portal redirect may go", () => {
  it("only to an https URL on the CRM's own origin", async () => {
    const { acceptablePortalUrl } = await import("@/lib/crm/portal-link");
    const origin = "https://crm.example.com";
    expect(acceptablePortalUrl("https://crm.example.com/?portal=abc", origin)).toBe("https://crm.example.com/?portal=abc");
    expect(acceptablePortalUrl("https://evil.example.com/?portal=abc", origin)).toBeNull();
    expect(acceptablePortalUrl("http://crm.example.com/?portal=abc", origin)).toBeNull();
    expect(acceptablePortalUrl("https://crm.example.com.evil.com/", origin)).toBeNull();
    expect(acceptablePortalUrl("javascript:alert(1)", origin)).toBeNull();
    expect(acceptablePortalUrl(undefined, origin)).toBeNull();
  });
});

describe("where the CRM's portal-link function is", () => {
  it("defaults to the Netlify layout; an override must be https on the CRM's own origin", async () => {
    const { portalLinkEndpoint } = await import("@/lib/crm/portal-link");
    const origin = "https://crm.example.com";
    expect(portalLinkEndpoint(origin, undefined)).toBe("https://crm.example.com/.netlify/functions/portal-link");
    expect(portalLinkEndpoint(origin, "https://crm.example.com/api/portal-link")).toBe("https://crm.example.com/api/portal-link");
    expect(portalLinkEndpoint(origin, "https://evil.example.com/x")).toBe("https://crm.example.com/.netlify/functions/portal-link");
    expect(portalLinkEndpoint(origin, "http://crm.example.com/x")).toBe("https://crm.example.com/.netlify/functions/portal-link");
    expect(portalLinkEndpoint(origin, "nonsense")).toBe("https://crm.example.com/.netlify/functions/portal-link");
  });
});

describe("quotation totals above 32 bits", () => {
  it("converts a ₹5.17 crore total to paise without losing it", () => {
    // The figure that failed to save: 5,170,500,000 paise is more than a 32-bit column holds.
    expect(toMinor(51_705_000)).toBe(5_170_500_000);
    expect(BigInt(toMinor(51_705_000))).toBe(5_170_500_000n);
  });
});
