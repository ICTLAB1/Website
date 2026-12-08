import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  GLOBAL_COUNTRIES,
  GLOBAL_COUNTRY_GROUPS,
  globalLeadSchema,
  globalLines,
  hasCountryCode,
  readGlobalLead,
} from "@/lib/global-lead";

/**
 * The international landing page's form: what it accepts, how it is written down, and
 * that the email sales receives still carries the lead source with the new answers.
 */

describe("the country menu", () => {
  it("lists the 37 campaign countries once each, in the business's groups, then Other", () => {
    const countries = GLOBAL_COUNTRY_GROUPS.flatMap((group) => group.countries);
    expect(countries).toHaveLength(37);
    expect(new Set(countries).size).toBe(37);
    expect(GLOBAL_COUNTRY_GROUPS.map((group) => group.countries.length)).toEqual([6, 13, 15, 3]);
    expect(GLOBAL_COUNTRY_GROUPS[1]!.countries).toEqual([
      "Nigeria", "Kenya", "South Africa", "Ghana", "Egypt", "Tanzania", "Uganda", "Rwanda",
      "Ethiopia", "Morocco", "Zambia", "Botswana", "Mauritius",
    ]);
    expect(GLOBAL_COUNTRY_GROUPS[2]!.countries).toEqual([
      "United Kingdom", "Ireland", "Germany", "France", "Netherlands", "Belgium", "Spain", "Italy",
      "Sweden", "Norway", "Denmark", "Finland", "Switzerland", "Austria", "Poland",
    ]);
    expect(GLOBAL_COUNTRIES.at(-1)).toBe("Other");
    expect(GLOBAL_COUNTRIES).toHaveLength(38);
  });
});

describe("the phone number", () => {
  it.each(["+971 50 123 4567", "+44 20 7946 0958", "00971501234567", "+1 (415) 555-0100"])("%s has a country code", (phone) => {
    expect(hasCountryCode(phone)).toBe(true);
  });
  it.each(["050 123 4567", "9711492098", "call me", ""])("%s does not", (phone) => {
    expect(hasCountryCode(phone)).toBe(false);
  });
});

describe("the form's own answers", () => {
  const form = (over: Record<string, string | string[] | undefined> = {}) => {
    const data = new FormData();
    const base: Record<string, string | string[]> = {
      country: "Kenya",
      customerType: "Reseller or IT partner",
      products: ["Microsoft", "Adobe"],
      users: "21–100",
      currency: "USD",
      message: "  Need renewals\nfor 40 seats ",
    };
    for (const [key, value] of Object.entries({ ...base, ...over })) {
      if (value === undefined) continue;
      for (const entry of Array.isArray(value) ? value : [value]) data.append(key, entry);
    }
    return data;
  };

  it("accepts a complete answer and flattens the message", () => {
    const parsed = globalLeadSchema.safeParse(readGlobalLead(form()));
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.message).toBe("Need renewals for 40 seats");
  });

  it("defaults the currency to USD and lets the message be left out", () => {
    const parsed = globalLeadSchema.safeParse(readGlobalLead(form({ currency: undefined, message: undefined })));
    expect(parsed.success && parsed.data.currency).toBe("USD");
  });

  it.each([
    ["a country that is not on the menu", { country: "Atlantis" }, "country"],
    ["no country", { country: "" }, "country"],
    ["no customer type", { customerType: "" }, "customerType"],
    ["no product", { products: [] }, "products"],
    ["a product that is not offered", { products: ["Kaspersky"] }, "products"],
    ["no users band", { users: "" }, "users"],
    ["a users band that is not offered", { users: "1000000" }, "users"],
  ])("refuses %s", (_name, over, field) => {
    const parsed = globalLeadSchema.safeParse(readGlobalLead(form(over)));
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues.map((issue) => issue.path[0])).toContain(field);
  });

  it("writes one line per product family, carrying the users band", () => {
    const parsed = globalLeadSchema.parse(readGlobalLead(form({ products: ["Autodesk", "Autodesk", "Other"] })));
    expect(globalLines(parsed)).toEqual([
      expect.objectContaining({ description: "Autodesk licences", note: "Users: 21–100" }),
      expect.objectContaining({ description: "Other licences", note: "Users: 21–100" }),
    ]);
  });
});

/* The action and the email -------------------------------------------------------- */

const created: Array<{ requirement: Record<string, unknown>; contact: Record<string, unknown> }> = [];
const sent: Array<{ subject: string; text: string }> = [];

vi.mock("@/lib/auth/session", () => ({ getSessionUser: vi.fn().mockResolvedValue(null) }));
vi.mock("@/lib/auth/guards", () => ({ canTransact: vi.fn().mockResolvedValue(true) }));
vi.mock("@/lib/auth/capabilities", () => ({ canInCompany: vi.fn().mockReturnValue(true) }));
vi.mock("@/lib/auth/request", () => ({ clientIp: vi.fn().mockResolvedValue("203.0.113.5") }));
vi.mock("@/lib/auth/rate-limit", () => ({
  hit: vi.fn().mockReturnValue({ allowed: true }),
  LIMITS: { enquiry: { limit: 100, windowSeconds: 60 } },
}));
vi.mock("@/lib/audit", () => ({ recordAudit: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/db", () => ({ prisma: { enquiry: { create: vi.fn(async () => ({ reference: "ENQ-2026-GLOBAL" })) } } }));
vi.mock("@/lib/crm/lead-events", () => ({ queueEnquiryForCrm: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/emails/acknowledgement", () => ({ sendAcknowledgement: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/mail", () => ({
  notifyInternal: vi.fn(async (message: { subject: string; text: string }) => {
    sent.push(message);
  }),
}));
vi.mock("@/lib/requirement-service", async (original) => {
  const actual = await original<typeof import("@/lib/requirement-service")>();
  return {
    ...actual,
    createRequirement: vi.fn(async (requirement: Record<string, unknown>, contact: Record<string, unknown>, context: unknown) => {
      created.push({ requirement, contact });
      return actual.createRequirement(requirement as never, contact as never, context as never);
    }),
  };
});

describe("a submission from the international page", () => {
  const post = (over: Record<string, string | string[] | undefined> = {}) => {
    const data = new FormData();
    const base: Record<string, string | string[]> = {
      form: "global",
      contactName: "Amina Bello",
      contactEmail: "amina@lagos-it.example",
      contactPhone: "+234 802 123 4567",
      companyName: "Lagos IT Services",
      country: "Nigeria",
      customerType: "Reseller or IT partner",
      products: ["Microsoft", "Autodesk"],
      users: "5–20",
      currency: "USD",
      message: "Renewals for twelve clients.",
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "global-licensing",
      gclid: "TEST-GCLID-123",
    };
    for (const [key, value] of Object.entries({ ...base, ...over })) {
      if (value === undefined) continue;
      for (const entry of Array.isArray(value) ? value : [value]) data.append(key, entry);
    }
    return data;
  };

  let submit: (typeof import("@/app/requirement/actions"))["submitRequirement"];
  beforeEach(async () => {
    created.length = 0;
    sent.length = 0;
    vi.resetModules();
    submit = (await vi.importActual<typeof import("@/app/requirement/actions")>("@/app/requirement/actions")).submitRequirement;
  });

  it("is accepted, and stored against the buyer's country", async () => {
    const result = await submit({ status: "idle" }, post());
    expect(result.status).toBe("success");
    expect(created[0]!.contact.country).toBe("Nigeria");
    expect(created[0]!.requirement.international).toEqual({
      country: "Nigeria",
      customerType: "Reseller or IT partner",
      currency: "USD",
      users: "5–20",
    });
  });

  it("puts the lead source, country, customer type and currency in the email to sales", async () => {
    await submit({ status: "idle" }, post());
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    const { text } = sent[0]!;
    expect(text).toMatch(/Lead source/i);
    expect(text).toMatch(/google/i);
    expect(text).toContain("Country: Nigeria");
    expect(text).toContain("Customer type: Reseller or IT partner");
    expect(text).toContain("Preferred currency: USD");
    expect(text).toContain("• Microsoft licences — Users: 5–20");
    expect(text).not.toMatch(/\d+ ×/);
    expect(text).toContain("Users: 5–20");
    // Nothing in the email asks for or mentions Indian tax details for an overseas lead.
    expect(text).not.toMatch(/GSTIN/);
  });

  it.each([
    ["a phone number without a country code", { contactPhone: "0802 123 4567" }, "contactPhone"],
    ["no country", { country: "" }, "country"],
    ["no product", { products: [] }, "products"],
    ["no users band", { users: "" }, "users"],
    ["no customer type", { customerType: "" }, "customerType"],
    ["no company", { companyName: "" }, "companyName"],
  ])("is refused for %s, against the right field", async (_name, over, field) => {
    const result = await submit({ status: "idle" }, post(over));
    expect(result.status).toBe("error");
    expect(Object.keys(result.fieldErrors ?? {})).toContain(field);
    expect(created).toHaveLength(0);
  });

  it("is refused when the hidden trap field is filled in", async () => {
    const result = await submit({ status: "idle" }, post({ website: "https://spam.example" }));
    expect(result.status).toBe("error");
    expect(created).toHaveLength(0);
  });
});
