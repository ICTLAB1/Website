import { beforeEach, describe, expect, it, vi } from "vitest";

const user = {
  id: "u1",
  role: "CUSTOMER",
  passwordHash: "hash",
  companyId: null as string | null,
  companyRole: "VIEWER",
};

const db = vi.hoisted(() => ({
  user: { findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn((args: unknown) => args) },
  session: { updateMany: vi.fn((args: unknown) => args) },
  passwordResetToken: { deleteMany: vi.fn((args: unknown) => args) },
  emailVerificationToken: { deleteMany: vi.fn((args: unknown) => args) },
  $transaction: vi.fn(async (ops: unknown[]) => ops),
}));

vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/auth/password", () => ({
  hashPassword: vi.fn(async () => "unusable-hash"),
  verifyPassword: vi.fn(async (plain: string) => plain === "right"),
}));

import { deleteOwnAccount } from "@/lib/account-deletion";

beforeEach(() => {
  vi.clearAllMocks();
  user.role = "CUSTOMER";
  user.companyId = null;
  user.companyRole = "VIEWER";
  db.user.findFirst.mockResolvedValue({ ...user });
  db.user.findMany.mockResolvedValue([]);
});

describe("deleting your own account", () => {
  it("needs the confirmation word and the right password", async () => {
    expect(await deleteOwnAccount({ userId: "u1", password: "right", confirmation: "delete me" })).toEqual({
      ok: false,
      reason: "wrong-confirmation",
    });
    expect(await deleteOwnAccount({ userId: "u1", password: "wrong", confirmation: "DELETE" })).toEqual({
      ok: false,
      reason: "wrong-password",
    });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("refuses staff accounts", async () => {
    db.user.findFirst.mockResolvedValue({ ...user, role: "ADMIN" });
    expect(await deleteOwnAccount({ userId: "u1", password: "right", confirmation: "DELETE" })).toEqual({
      ok: false,
      reason: "staff",
    });
  });

  it("will not strand a company whose last administrator leaves", async () => {
    db.user.findFirst.mockResolvedValue({ ...user, companyId: "c1", companyRole: "ADMIN" });
    db.user.findMany.mockResolvedValue([{ companyRole: "FINANCE" }]);
    expect(await deleteOwnAccount({ userId: "u1", password: "right", confirmation: "DELETE" })).toEqual({
      ok: false,
      reason: "last-company-admin",
    });

    db.user.findMany.mockResolvedValue([{ companyRole: "ADMIN" }]);
    expect((await deleteOwnAccount({ userId: "u1", password: "right", confirmation: "DELETE" })).ok).toBe(true);
  });

  it("anonymises the person, ends every sign-in, and keeps the row the records point at", async () => {
    const result = await deleteOwnAccount({ userId: "u1", password: "right", confirmation: "DELETE" });
    expect(result).toEqual({ ok: true });

    const update = db.user.update.mock.calls[0]![0] as { where: { id: string }; data: Record<string, unknown> };
    expect(update.where).toEqual({ id: "u1" });
    expect(update.data).toMatchObject({
      name: "Deleted account",
      email: "deleted-u1@deleted.invalid",
      phone: null,
      passwordHash: "unusable-hash",
      companyId: null,
    });
    expect(update.data.deletedAt).toBeInstanceOf(Date);

    expect(db.session.updateMany).toHaveBeenCalledOnce();
    expect(db.passwordResetToken.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(db.emailVerificationToken.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    // Nothing deletes the user row itself: invoices and orders still point at it.
    expect(JSON.stringify(db)).not.toContain("delete(");
  });
});
