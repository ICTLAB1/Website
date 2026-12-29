/**
 * Creates (or resets the password of) a staff account for the techzoid.ae admin.
 *
 * Run on the server, inside the running app container:
 *
 *   docker compose exec -e UAE_ADMIN_EMAIL=name@example.com -e UAE_ADMIN_NAME="Full Name" \
 *     -e UAE_ADMIN_PASSWORD='a-strong-password' app node scripts/audit/create-uae-admin.mjs
 *
 * The account belongs to the UAE site (region AE): it signs in at techzoid.ae/login and opens /admin. It cannot sign
 * in to the Indian site. The password is read from the environment, never from an argument, and is not printed.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const email = (process.env.UAE_ADMIN_EMAIL ?? "").trim().toLowerCase();
const name = (process.env.UAE_ADMIN_NAME ?? "").trim();
const password = process.env.UAE_ADMIN_PASSWORD ?? "";

const problems = [];
if (password.length < 10) problems.push("Use at least 10 characters.");
if (password.length > 200) problems.push("Use at most 200 characters.");
if (!/[a-z]/.test(password)) problems.push("Include a lowercase letter.");
if (!/[A-Z]/.test(password)) problems.push("Include an uppercase letter.");
if (!/[0-9]/.test(password)) problems.push("Include a number.");

if (!email.includes("@") || !name) {
  console.error("Set UAE_ADMIN_EMAIL and UAE_ADMIN_NAME.");
  process.exit(1);
}
if (problems.length > 0) {
  console.error(`The password is not strong enough: ${problems.join(" ")}`);
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, region: true } });
  if (existing && existing.region !== "AE") {
    throw new Error("That address already belongs to an account on the Indian site. Use a different address.");
  }
  const data = {
    name,
    passwordHash: await bcrypt.hash(password, 12),
    role: "ADMIN",
    region: "AE",
    emailVerified: new Date(),
    deletedAt: null,
    failedLogins: 0,
    lockedUntil: null,
  };
  if (existing) await prisma.user.update({ where: { email }, data });
  else await prisma.user.create({ data: { email, ...data } });
  console.log(`${existing ? "Updated" : "Created"} the UAE admin account for ${email}.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
