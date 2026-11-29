import "server-only";

import { prisma } from "@/lib/db";
import { hashToken, safeEqual } from "@/lib/auth/tokens";
import { CODE_TTL_MINUTES, MAX_CODE_ATTEMPTS, checkCode, formatCodeForDisplay, generateCode, isWellFormedCode, normaliseCode } from "@/lib/auth/otp";
import { escapeHtml, sendMail } from "@/lib/mail";
import { getSiteConfig } from "@/lib/site-config";
import { logger } from "@/lib/logger";

/**
 * Proving that an applicant can read the official email address they gave.
 *
 * Built on the same rules as the account email code (six digits from a CSPRNG,
 * ten minutes, five guesses, only the HMAC stored), with two additions for an
 * application: the code is bound to the application and to the exact address it
 * was sent to, so changing the address afterwards cannot reuse an old proof, and
 * requests are limited so the form cannot be used to flood an inbox.
 */

const COOLDOWN_SECONDS = 60;
const MAX_PER_HOUR = 6;

export type SendResult = { ok: true; delivered: boolean } | { ok: false; error: string };

export async function sendEmailCode(input: { accountId: string; email: string; name: string }): Promise<SendResult> {
  const now = Date.now();
  const recent = await prisma.resellerEmailCode.findMany({ where: { accountId: input.accountId, purpose: "contact", createdAt: { gte: new Date(now - 3600_000) } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (recent.length >= MAX_PER_HOUR) return { ok: false, error: "Too many codes requested. Please try again in an hour." };
  const last = recent[0];
  if (last && now - last.createdAt.getTime() < COOLDOWN_SECONDS * 1000) {
    return { ok: false, error: `Please wait ${Math.ceil((COOLDOWN_SECONDS * 1000 - (now - last.createdAt.getTime())) / 1000)} seconds before asking for another code.` };
  }

  // Only the newest code works.
  await prisma.resellerEmailCode.updateMany({ where: { accountId: input.accountId, purpose: "contact", usedAt: null }, data: { usedAt: new Date() } });
  const code = generateCode();
  await prisma.resellerEmailCode.create({ data: { accountId: input.accountId, purpose: "contact", email: input.email, codeHash: hashToken(code), expiresAt: new Date(now + CODE_TTL_MINUTES * 60_000) } });

  const config = await getSiteConfig();
  const { delivered } = await sendMail({
    to: input.email,
    subject: `Your verification code — ${config.tradingName} reseller application`,
    text: [
      `Hello ${input.name},`,
      "",
      "Use this code to confirm that this is your company's official email address for your reseller application:",
      "",
      formatCodeForDisplay(code),
      "",
      `It expires in ${CODE_TTL_MINUTES} minutes and can be entered ${MAX_CODE_ATTEMPTS} times.`,
      "If you did not start an application, ignore this message. Nobody can use the code without access to your application.",
      "",
      config.tradingName,
    ].join("\n"),
    html: [
      `<p>Hello ${escapeHtml(input.name)},</p>`,
      "<p>Use this code to confirm that this is your company's official email address for your reseller application:</p>",
      `<p style="font-size:28px;font-weight:700;letter-spacing:0.12em;font-family:monospace">${escapeHtml(formatCodeForDisplay(code))}</p>`,
      `<p>It expires in ${CODE_TTL_MINUTES} minutes and can be entered ${MAX_CODE_ATTEMPTS} times.</p>`,
      "<p>If you did not start an application, ignore this message. Nobody can use the code without access to your application.</p>",
      `<p>${escapeHtml(config.tradingName)}</p>`,
    ].join(""),
    purpose: "transactional",
  });
  if (!delivered) {
    // Same fallback the account email code has: on a deployment without mail the code is in the (privileged) server log rather than lost.
    logger.info("reseller_email_code_not_emailed", { accountId: input.accountId, email: input.email, code });
  }
  return { ok: true, delivered };
}

export type VerifyResult = { ok: true } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  malformed: "Enter the 6-digit code from the email.",
  expired: "That code has expired. Request a new one.",
  used: "That code has already been used. Request a new one.",
  locked: "Too many wrong attempts. Request a new code.",
};

export async function verifyEmailCode(input: { accountId: string; entered: string }): Promise<VerifyResult> {
  const code = normaliseCode(input.entered);
  if (!isWellFormedCode(code)) return { ok: false, error: MESSAGES.malformed! };
  const account = await prisma.resellerAccount.findUnique({ where: { id: input.accountId }, select: { contactEmail: true } });
  if (!account) return { ok: false, error: "No application found." };
  const record = await prisma.resellerEmailCode.findFirst({ where: { accountId: input.accountId, purpose: "contact", usedAt: null }, orderBy: { createdAt: "desc" } });
  if (!record) return { ok: false, error: "Request a code first." };
  // The code proves the address it was sent to. If the address on the application has changed since, it proves nothing.
  if (record.email.toLowerCase() !== account.contactEmail.toLowerCase()) return { ok: false, error: "The official email was changed after this code was sent. Request a new code." };

  const matches = safeEqual(record.codeHash, hashToken(code));
  const verdict = checkCode(code, { expiresAt: record.expiresAt, usedAt: record.usedAt, attempts: record.attempts, codeHash: record.codeHash }, matches);
  if (!verdict.ok) {
    if (verdict.reason === "wrong") {
      await prisma.resellerEmailCode.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
      return { ok: false, error: `That code is not right. ${verdict.remaining ?? 0} attempt${verdict.remaining === 1 ? "" : "s"} left.` };
    }
    return { ok: false, error: MESSAGES[verdict.reason] ?? "That code could not be used." };
  }
  await prisma.$transaction([
    prisma.resellerEmailCode.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.resellerAccount.update({ where: { id: input.accountId }, data: { contactEmailVerifiedAt: new Date(), contactEmailVerified: record.email } }),
  ]);
  return { ok: true };
}
