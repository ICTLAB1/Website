import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { clampLimit, formatCursor, parseCursor } from "@/lib/crm/feed";
import { decideInbound, inboundEnvelopeSchema, normaliseCrmEnvelope } from "@/lib/crm/inbound";
import { leadEventData } from "@/lib/crm/lead-events";
import { crmStageOf } from "@/lib/crm/deal-service";

describe("lead event for the CRM", () => {
  const data = leadEventData({
    reference: "ENQ-2026-ABC123",
    kind: "enquiry",
    company: "Acme Pvt Ltd",
    contact: "Asha",
    email: "asha@acme.example",
    phone: "+91 9876543210",
    leadSourceLabel: "Google Ads – IN | Search | Licensing",
    utmTerm: "m365",
    note: "x".repeat(5000),
  });

  it("files under the enquiry reference, which is the CRM's join key", () => {
    expect(data.dealId).toBe("ENQ-2026-ABC123");
    expect(data.enquiryId).toBe("ENQ-2026-ABC123");
    expect(data.stage).toBe("lead");
  });
  it("carries the contact and the lead source in the CRM's field names", () => {
    expect(data).toMatchObject({
      company: "Acme Pvt Ltd",
      contact: "Asha",
      email: "asha@acme.example",
      source: "Google Ads – IN | Search | Licensing",
      utm_term: "m365",
    });
  });
  it("bounds the note and omits empty fields", () => {
    expect((data.note as string).length).toBe(1500);
    expect(data).not.toHaveProperty("gstin");
    expect(leadEventData({ reference: "R", kind: "contact", company: null, contact: "A", email: "a@b.c", phone: null }).source).toBe("Website");
  });
});

describe("stages", () => {
  it("speak the CRM's words", () => {
    expect(crmStageOf("NEW")).toBe("lead");
    expect(crmStageOf("QUALIFYING")).toBe("qualified");
    expect(crmStageOf("WON")).toBe("won");
  });
});

describe("the pull cursor", () => {
  it("round-trips and rejects junk", () => {
    const at = new Date("2026-12-01T10:00:00.123Z");
    expect(parseCursor(formatCursor({ at, id: "abc" }))).toEqual({ at, id: "abc" });
    expect(parseCursor("nonsense")).toBeNull();
    expect(parseCursor("2026-12-01T10:00:00Z|")).toBeNull();
    expect(parseCursor(null)).toBeNull();
  });
  it("clamps the page size", () => {
    expect(clampLimit(null)).toBe(50);
    expect(clampLimit("5000")).toBe(100);
    expect(clampLimit("0")).toBe(50);
    expect(clampLimit("10")).toBe(10);
  });
});

describe("the CRM's own envelope", () => {
  const crmEvent = (kind: string, data: Record<string, unknown>) => ({
    version: 1,
    id: "evt-1",
    kind,
    occurredAt: "2026-12-01T10:00:00.000Z",
    data,
  });
  const current = { stage: "NEW", stageChangedAt: new Date("2026-12-01T09:00:00Z") };

  it("gets an entity from dealId, dropping the CRM's web- prefix", () => {
    const parsed = inboundEnvelopeSchema.parse(
      normaliseCrmEnvelope(crmEvent("deal.stage_changed", { dealId: "web-ENQ-2026-ABC123", toStage: "quoted", value: 5000 })),
    );
    expect(parsed.entity).toEqual({ type: "Deal", id: "ENQ-2026-ABC123" });
    expect(decideInbound(parsed, current)).toMatchObject({ verdict: "apply", action: { type: "stage", stage: "QUOTED" } });
  });
  it("supplies a reason for a loss made in the CRM", () => {
    const parsed = inboundEnvelopeSchema.parse(normaliseCrmEnvelope(crmEvent("deal.lost", { dealId: "web-DEAL-1" })));
    expect(decideInbound(parsed, current)).toMatchObject({ verdict: "apply", action: { stage: "LOST" } });
  });
  it("leaves this platform's own shape alone", () => {
    const own = { ...crmEvent("deal.won", {}), entity: { type: "Deal", id: "DEAL-9" } };
    expect(normaliseCrmEnvelope(own)).toEqual({ ...own, data: {} });
  });
});
