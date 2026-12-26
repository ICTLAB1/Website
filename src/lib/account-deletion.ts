import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

/**
 * Closing a customer's own account.
 *
 * ## What "delete" means here
 *
 * The person is removed from the account; the business records are not. Invoices, orders and licence
 * records are kept for the periods the privacy policy publishes (eight years for books of account,
 * six years for GST records) because the law requires it, and an invoice cannot be deleted because its
 * recipient asked. So the user row stays, as an anonymous shell those records point at, and everything
 * that identifies the person is removed from it:
 *
 *  - name, email and phone are replaced; the email becomes an address that can never receive mail;
 *  - the password hash is replaced with the hash of random bytes nobody holds, so no sign-in can succeed;
 *  - every session is revoked and every password-reset and email-verification token is deleted;
 *  - `deletedAt` is set, which is what the sign-in, reset and admin screens already check.
 *
 * Enquiries, quotations, orders and support tickets are untouched: they carry the contact details given
 * at the time, they are what the retention table covers, and the grievance officer can erase an enquiry
 * that is outside its period.
 *
 * ## Who may use it
 *
 * Customers only. Staff accounts are managed by an administrator, because removing one changes who can
 * run the business. A company administrator who is the last one while colleagues remain is asked to
 * hand over first; otherwise the company would be left with people and nobody able to manage them.
 */

export const CONFIRMATION_WORD = "DELETE";

export type DeletionRefusal =
  | "staff"
  | "wrong-confirmation"
  | "wrong-password"
  | "last-company-admin"
  | "not-found";

export const REFUSALS: Record<DeletionRefusal, string> = {
  staff: "Staff accounts are closed by an administrator. Please ask them.",
  "wrong-confirmation": `Type ${CONFIRMATION_WORD} in capitals to confirm.`,
  "wrong-password": "That password is not correct.",
  "last-company-admin":
    "You are the only administrator of your company and other people still use it. Make one of them an administrator first, or ask them to leave, then try again.",
  "not-found": "That account no longer exists.",
};

export async function deleteOwnAccount(input: {
  userId: string;
  password: string;
  confirmation: string;
}): Promise<{ ok: true } | { ok: false; reason: DeletionRefusal }> {
  if (input.confirmation.trim() !== CONFIRMATION_WORD) return { ok: false, reason: "wrong-confirmation" };

  const user = await prisma.user.findFirst({
    where: { id: input.userId, deletedAt: null },
    select: { id: true, role: true, passwordHash: true, companyId: true, companyRole: true },
  });
  if (!user) return { ok: false, reason: "not-found" };
  if (user.role !== "CUSTOMER") return { ok: false, reason: "staff" };

  if (!(await verifyPassword(input.password, user.passwordHash))) {
    return { ok: false, reason: "wrong-password" };
  }

  if (user.companyId && user.companyRole === "ADMIN") {
    const others = await prisma.user.findMany({
      where: { companyId: user.companyId, deletedAt: null, id: { not: user.id } },
      select: { companyRole: true },
    });
    if (others.length > 0 && !others.some((other) => other.companyRole === "ADMIN")) {
      return { ok: false, reason: "last-company-admin" };
    }
  }

  // Nobody knows this value, including us: it is hashed immediately and never stored in the clear.
  const unusable = await hashPassword(randomBytes(32).toString("hex"));

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        name: "Deleted account",
        email: `deleted-${user.id}@deleted.invalid`,
        phone: null,
        passwordHash: unusable,
        emailVerified: null,
        companyId: null,
        deletedAt: new Date(),
        failedLogins: 0,
        lockedUntil: null,
      },
    }),
    prisma.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
  ]);

  return { ok: true };
}
