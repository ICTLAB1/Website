import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * GSTIN auto-fill: the instant check, the 30-day cache and the answer a form gets.
 *
 * The cache rules are the point. Good answers are reused for 30 days; a failed or refused call is
 * never remembered; and a cached answer does not spend the visitor's lookup allowance.
 */

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/request", () => ({ clientIp: async () => "203.0.113.9" }));
vi.mock("@/lib/logger", () => ({
  logger: { warn: () => {}, info: () => {}, error: () => {} },
}));

const GSTIN = "07AAICT5606J1Z4";
const DAY = 24 * 60 * 60 * 1000;

const store = new Map<
  string,
  { gstin: string; details: unknown; fetchedAt: Date; expiresAt: Date }
>();
vi.mock("@/lib/db", () => ({
  prisma: {
    gstinLookupCache: {
      findUnique: async ({ where }: { where: { gstin: string } }) =>
        store.get(where.gstin) ?? null,
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { gstin: string };
        create: never;
        update: never;
      }) => {
        store.set(where.gstin, {
          ...(store.get(where.gstin) ?? (create as object)),
          ...(update as object),
        } as never);
      },
    },
  },
}));

const lookup = vi.fn();
vi.mock("@/lib/gstin-lookup", async () => {
  const status = await import("@/lib/gstin-lookup-status");
  return {
    lookupGstin: (...args: unknown[]) => lookup(...args),
    registrationIsActive: status.registrationIsActive,
  };
});

const details = (over: Record<string, unknown> = {}) => ({
  gstin: GSTIN,
  valid: true,
  status: "Active",
  stateCode: "07",
  stateName: "Delhi",
  legalName: "EXAMPLE TRADERS PRIVATE LIMITED",
  tradeName: "Example Traders",
  address: {
    line1: "12, Main Road",
    line2: "Pitampura",
    city: "Pitampura",
    state: "Delhi",
    postcode: "110034",
  },
  constitution: null,
  taxpayerType: null,
  registeredOn: null,
  cancelledOn: null,
  source: "search",
  ...over,
});

beforeEach(() => {
  store.clear();
  lookup.mockReset();
});

describe("the instant offline check", () => {
  it("says nothing until 15 characters are typed", async () => {
    const { offlineGstinCheck } = await import("@/lib/gstin");
    expect(offlineGstinCheck("").status).toBe("empty");
    expect(offlineGstinCheck("07AAIC").status).toBe("partial");
  });

  it("reads the state and the PAN out of a good number", async () => {
    const { offlineGstinCheck } = await import("@/lib/gstin");
    expect(offlineGstinCheck(" 07aaict5606j1z4 ")).toEqual({
      status: "ok",
      gstin: GSTIN,
      stateName: "Delhi",
      pan: "AAICT5606J",
    });
  });

  it("separates a wrong layout from a mistyped character", async () => {
    const { offlineGstinCheck } = await import("@/lib/gstin");
    expect(offlineGstinCheck("ZZAAICT5606J1Z4").status).not.toBe("ok");
    expect(
      offlineGstinCheck("07AAICT5606J1Z4".replace("Z4", "Z5")).status,
    ).toBe("checksum");
  });
});

describe("the 30-day cache", () => {
  it("asks the provider once and reuses the answer", async () => {
    lookup.mockResolvedValue({ ok: true, details: details() });
    const { lookupGstinCached } = await import("@/lib/gstin-cache");
    const now = new Date("2027-01-10T00:00:00Z");

    const first = await lookupGstinCached(GSTIN, now);
    const second = await lookupGstinCached(
      GSTIN,
      new Date(now.getTime() + 29 * DAY),
    );

    expect(lookup).toHaveBeenCalledTimes(1);
    expect(first).toMatchObject({ ok: true, cached: false });
    expect(second).toMatchObject({ ok: true, cached: true });
  });

  it("asks again once 30 days have passed", async () => {
    lookup.mockResolvedValue({ ok: true, details: details() });
    const { lookupGstinCached } = await import("@/lib/gstin-cache");
    const now = new Date("2027-01-10T00:00:00Z");

    await lookupGstinCached(GSTIN, now);
    await lookupGstinCached(GSTIN, new Date(now.getTime() + 30 * DAY + 1000));

    expect(lookup).toHaveBeenCalledTimes(2);
  });

  it("never remembers a failure", async () => {
    lookup.mockResolvedValue({ ok: false, reason: "unreachable" });
    const { lookupGstinCached } = await import("@/lib/gstin-cache");

    await lookupGstinCached(GSTIN);
    await lookupGstinCached(GSTIN);

    expect(lookup).toHaveBeenCalledTimes(2);
    expect(store.size).toBe(0);
  });

  it("does not call the provider for a number that fails its own check", async () => {
    const { lookupGstinCached } = await import("@/lib/gstin-cache");
    expect(await lookupGstinCached("07AAICT5606J1Z5")).toEqual({
      ok: false,
      reason: "malformed",
    });
    expect(lookup).not.toHaveBeenCalled();
  });

  it("refuses a paid call when the allowance is spent, but still serves the cache", async () => {
    lookup.mockResolvedValue({ ok: true, details: details() });
    const { lookupGstinCached } = await import("@/lib/gstin-cache");

    expect(
      await lookupGstinCached(GSTIN, new Date(), { allow: () => false }),
    ).toEqual({ ok: false, reason: "refused" });
    expect(lookup).not.toHaveBeenCalled();

    await lookupGstinCached(GSTIN);
    expect(
      await lookupGstinCached(GSTIN, new Date(), { allow: () => false }),
    ).toMatchObject({ ok: true, cached: true });
  });

  it("keeps a cancelled registration, so the warning is not a paid call each time", async () => {
    lookup.mockResolvedValue({
      ok: true,
      details: details({ status: "Cancelled", cancelledOn: "01/04/2025" }),
    });
    const { cachedGstinDetails, lookupGstinCached } =
      await import("@/lib/gstin-cache");
    await lookupGstinCached(GSTIN);
    expect((await cachedGstinDetails(GSTIN))?.status).toBe("Cancelled");
  });
});

describe("what a form is told", () => {
  it("fills the names, address, pincode and state of an active registration", async () => {
    lookup.mockResolvedValue({ ok: true, details: details() });
    const { checkGstin } = await import("@/app/gstin/actions");
    const answer = await checkGstin(GSTIN.toLowerCase());
    expect(answer).toMatchObject({
      kind: "found",
      gstStatus: "active",
      message: null,
      fields: {
        legalName: "EXAMPLE TRADERS PRIVATE LIMITED",
        tradeName: "Example Traders",
        pincode: "110034",
        state: "Delhi",
      },
      pan: "AAICT5606J",
    });
  });

  it("says plainly that a cancelled registration is cancelled", async () => {
    lookup.mockResolvedValue({
      ok: true,
      details: details({ status: "Cancelled" }),
    });
    const { checkGstin } = await import("@/app/gstin/actions");
    const answer = await checkGstin(GSTIN);
    expect(answer).toMatchObject({ kind: "found", gstStatus: "cancelled" });
    expect((answer as { message: string }).message).toMatch(/cancelled/i);
  });

  it("says a number that fails its check is invalid, without calling anyone", async () => {
    const { checkGstin } = await import("@/app/gstin/actions");
    const answer = await checkGstin("07AAICT5606J1Z5");
    expect(answer.kind).toBe("invalid");
    expect(lookup).not.toHaveBeenCalled();
  });

  it("keeps the state and PAN when the GST system cannot be reached, and does not block", async () => {
    lookup.mockResolvedValue({ ok: false, reason: "unreachable" });
    const { checkGstin } = await import("@/app/gstin/actions");
    expect(await checkGstin(GSTIN)).toMatchObject({
      kind: "unavailable",
      stateName: "Delhi",
      pan: "AAICT5606J",
    });
  });

  it("tells a missing registration apart from an outage", async () => {
    lookup.mockResolvedValue({ ok: false, reason: "not_found" });
    const { checkGstin } = await import("@/app/gstin/actions");
    expect((await checkGstin(GSTIN)).kind).toBe("not_found");
  });
});
