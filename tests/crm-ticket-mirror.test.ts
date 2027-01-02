import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => {
  const supportTicket = { findUnique: vi.fn(), update: vi.fn() };
  const ticketMessage = { createMany: vi.fn() };
  return {
    supportTicket,
    ticketMessage,
    $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn({ supportTicket, ticketMessage })),
  };
});
vi.mock("@/lib/db", () => ({ prisma: db }));

import { mirrorTicket, ticketPayloadSchema } from "@/lib/crm/ticket-mirror";

/**
 * What the sales team's CRM tells us about a ticket raised here.
 *
 * WHAT THESE PROTECT, worst first:
 *
 *   1. A RETRY DOES NOT UNDO REAL WORK. Deliveries arrive late and out of
 *      order; a retry of "we are looking at it" must not undo "resolved".
 *   2. THE SAME REPLY IS NOT SHOWN TEN TIMES. The CRM pushes a ticket's
 *      whole visible thread on every change.
 *   3. THE CUSTOMER'S OWN WORDS ARE NEVER EDITED BY A ROUND TRIP. The
 *      subject and description are theirs.
 *   4. "WAITING ON YOU" IS NOT DOWNGRADED to "we are working on it" —
 *      only one of those tells the customer they are the hold-up.
 *   5. A TICKET IS NEVER CREATED FROM OUTSIDE. One that exists only on the
 *      CRM was raised by phone or across a desk.
 */

const payload = (over: Record<string, unknown> = {}) =>
  ticketPayloadSchema.parse({
    websiteRef: "TKT-2027-AB12CD",
    crmReference: "TK-0042",
    updatedAt: 2_000,
    status: "IN_PROGRESS",
    priority: "HIGH",
    firstReplyAt: "2027-01-02T11:30:00.000Z",
    resolvedAt: null,
    respondBy: "2027-01-02T14:00:00.000Z",
    resolveBy: "2027-01-03T10:00:00.000Z",
    replies: [{ id: "e1", body: "We are on it.", authorName: "Rahul", createdAt: "2027-01-02T11:30:00.000Z" }],
    ...over,
  });


/* `mock.calls[0]` is possibly-undefined under noUncheckedIndexedAccess, and a
   test that silently read `undefined` would pass while asserting nothing. */
const updateData = (): Record<string, unknown> => {
  const call = db.supportTicket.update.mock.calls[0];
  expect(call, "expected an update").toBeDefined();
  return call![0].data as Record<string, unknown>;
};
const createdRows = (): Array<Record<string, unknown>> => {
  const call = db.ticketMessage.createMany.mock.calls[0];
  expect(call, "expected a createMany").toBeDefined();
  return call![0].data as Array<Record<string, unknown>>;
};
const skipsDuplicates = (): boolean => db.ticketMessage.createMany.mock.calls[0]![0].skipDuplicates;

beforeEach(() => {
  vi.clearAllMocks();
  db.supportTicket.findUnique.mockResolvedValue({ id: "t-1", status: "OPEN", crmStampMs: null });
  db.supportTicket.update.mockResolvedValue({});
  db.ticketMessage.createMany.mockResolvedValue({ count: 1 });
});

describe("applying what the desk has done", () => {
  it("records the status, the priority and their reference", async () => {
    const out = await mirrorTicket(payload());
    expect(out.status).toBe("applied");

    const data = updateData();
    expect(data).toMatchObject({ status: "IN_PROGRESS", priority: "HIGH", crmReference: "TK-0042" });
    expect(data.crmStampMs).toBe(BigInt(2_000));
  });

  it("never writes the subject, the description or the category", async () => {
    /* The customer wrote those. A round trip that can edit what somebody
       said is one that will eventually do it. */
    await mirrorTicket(payload());
    const data = updateData();
    expect(data.subject).toBeUndefined();
    expect(data.message).toBeUndefined();
    expect(data.category).toBeUndefined();
  });

  it("adds the desk's replies to the thread, marked as ours", async () => {
    await mirrorTicket(payload());
    expect(createdRows()[0]).toMatchObject({ ticketId: "t-1", body: "We are on it.", fromStaff: true, crmEventId: "e1" });
    expect(skipsDuplicates()).toBe(true);
  });

  it("clears resolvedAt when a ticket is reopened", async () => {
    /* Leaving yesterday's timestamp there would make every response-time
       figure that reads it wrong. */
    await mirrorTicket(payload({ status: "OPEN", resolvedAt: null }));
    expect(updateData().resolvedAt).toBeNull();
  });
});

describe("deliveries that arrive out of order", () => {
  it("ignores one older than what we already hold", async () => {
    /* THE ONE THAT WOULD LOSE REAL WORK. */
    db.supportTicket.findUnique.mockResolvedValue({ id: "t-1", status: "RESOLVED", crmStampMs: BigInt(5_000) });
    const out = await mirrorTicket(payload({ updatedAt: 2_000 }));

    expect(out.status).toBe("stale");
    expect(db.supportTicket.update).not.toHaveBeenCalled();
    expect(db.ticketMessage.createMany).not.toHaveBeenCalled();
  });

  it("ignores a redelivery of exactly the state we hold", async () => {
    db.supportTicket.findUnique.mockResolvedValue({ id: "t-1", status: "OPEN", crmStampMs: BigInt(2_000) });
    expect((await mirrorTicket(payload({ updatedAt: 2_000 }))).status).toBe("stale");
  });

  it("applies one that is genuinely newer", async () => {
    db.supportTicket.findUnique.mockResolvedValue({ id: "t-1", status: "OPEN", crmStampMs: BigInt(1_000) });
    expect((await mirrorTicket(payload({ updatedAt: 2_000 }))).status).toBe("applied");
  });
});

describe("the status this side has and the CRM does not", () => {
  it("keeps 'waiting on you' rather than taking 'we are working on it'", async () => {
    /* Both are in_progress on the CRM. Only one tells the customer they
       are the one holding the ticket up. */
    db.supportTicket.findUnique.mockResolvedValue({ id: "t-1", status: "WAITING_ON_CUSTOMER", crmStampMs: null });
    await mirrorTicket(payload({ status: "IN_PROGRESS" }));
    expect(updateData().status).toBe("WAITING_ON_CUSTOMER");
  });

  it("still lets the desk resolve or close a waiting ticket", async () => {
    for (const status of ["RESOLVED", "CLOSED", "OPEN"]) {
      vi.clearAllMocks();
      db.supportTicket.findUnique.mockResolvedValue({ id: "t-1", status: "WAITING_ON_CUSTOMER", crmStampMs: null });
      db.ticketMessage.createMany.mockResolvedValue({ count: 0 });
      await mirrorTicket(payload({ status, replies: [] }));
      expect(updateData().status, status).toBe(status);
    }
  });
});

describe("a ticket this side has never heard of", () => {
  it("is ignored, never created", async () => {
    /* One that exists only on the CRM was raised by phone, by e-mail or
       across a desk. Publishing it into an account area the caller may
       not even have is a surprise, not a feature. */
    db.supportTicket.findUnique.mockResolvedValue(null);
    const out = await mirrorTicket(payload());

    expect(out.status).toBe("unknown");
    expect(db.supportTicket.update).not.toHaveBeenCalled();
  });
});

describe("what the payload will accept", () => {
  it("refuses a status or priority neither side uses", () => {
    expect(ticketPayloadSchema.safeParse({ ...payload(), status: "ON_FIRE" }).success).toBe(false);
    expect(ticketPayloadSchema.safeParse({ ...payload(), priority: "CATASTROPHIC" }).success).toBe(false);
  });

  it("refuses a delivery with no reference to attach to", () => {
    expect(ticketPayloadSchema.safeParse({ ...payload(), websiteRef: "" }).success).toBe(false);
  });

  it("bounds the reply list, so one delivery is not an unbounded write", () => {
    const many = Array.from({ length: 201 }, (_, i) => ({ id: `e${i}`, body: "x" }));
    expect(ticketPayloadSchema.safeParse({ ...payload(), replies: many }).success).toBe(false);
  });

  it("bounds a reply's length", () => {
    const long = [{ id: "e1", body: "x".repeat(4_001) }];
    expect(ticketPayloadSchema.safeParse({ ...payload(), replies: long }).success).toBe(false);
  });

  it("takes a ticket with no replies at all", async () => {
    db.ticketMessage.createMany.mockResolvedValue({ count: 0 });
    const out = await mirrorTicket(payload({ replies: [] }));
    expect(out.status).toBe("applied");
    expect(db.ticketMessage.createMany).not.toHaveBeenCalled();
  });
});
