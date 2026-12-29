import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

import { passwordPolicyErrors } from "../src/lib/password-policy";

/**
 * Creates (or resets the password of) a staff account for the techzoid.ae admin. Run it on the server, by hand:
 *
 *   UAE_ADMIN_EMAIL=name@example.com UAE_ADMIN_NAME="Full Name" UAE_ADMIN_PASSWORD='...' \
 *     npx tsx scripts/create-uae-admin.ts
 *
 * The account belongs to the UAE site (region AE) and signs in at techzoid.ae/login, then opens /admin. It cannot
 * sign in to the Indian site. The password is read from the environment, never from an argument, and is not printed.
 */
async function main() {
  const email = (process.env.UAE_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const name = (process.env.UAE_ADMIN_NAME ?? "").trim();
  const password = process.env.UAE_ADMIN_PASSWORD ?? "";
  if (!email.includes("@") || !name) throw new Error("Set UAE_ADMIN_EMAIL and UAE_ADMIN_NAME.");
  const problems = passwordPolicyErrors(password);
  if (problems.length > 0) throw new Error(`The password is not strong enough: ${problems.join(" ")}`);

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, region: true, role: true } });
    if (existing && existing.region !== "AE") {
      throw new Error("That address already belongs to an account on the Indian site. Use a different address.");
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const data = { name, passwordHash, role: "ADMIN" as const, region: "AE", emailVerified: new Date(), deletedAt: null, failedLogins: 0, lockedUntil: null };
    if (existing) await prisma.user.update({ where: { email }, data });
    else await prisma.user.create({ data: { email, ...data } });
    console.log(`${existing ? "Updated" : "Created"} the UAE admin account for ${email}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
