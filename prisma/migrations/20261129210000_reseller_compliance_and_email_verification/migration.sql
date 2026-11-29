-- Reseller compliance: email OTP verification, beneficial ownership, PEP, declarations, risk rating, checklist, onboarding history. Additive only.
-- CreateEnum
CREATE TYPE "ResellerCheckStatus" AS ENUM ('PENDING', 'PASSED', 'FAILED', 'NOT_APPLICABLE');

-- AlterTable
ALTER TABLE "ResellerAccount" ADD COLUMN     "contactEmailVerified" TEXT,
ADD COLUMN     "contactEmailVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "declarations" JSONB,
ADD COLUMN     "kycReviewDueAt" TIMESTAMP(3),
ADD COLUMN     "noOwnerOver25" BOOLEAN,
ADD COLUMN     "owners" JSONB,
ADD COLUMN     "pepDeclared" BOOLEAN,
ADD COLUMN     "pepDetails" TEXT,
ADD COLUMN     "riskLevel" TEXT,
ADD COLUMN     "riskReasons" JSONB;

-- CreateTable
CREATE TABLE "ResellerComplianceCheck" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "status" "ResellerCheckStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "checkedByUserId" TEXT,
    "checkedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResellerComplianceCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerOnboardingEvent" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "actorUserId" TEXT,
    "actorKind" TEXT NOT NULL DEFAULT 'applicant',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerOnboardingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerEmailCode" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerEmailCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResellerComplianceCheck_accountId_key_key" ON "ResellerComplianceCheck"("accountId", "key");

-- CreateIndex
CREATE INDEX "ResellerOnboardingEvent_accountId_createdAt_idx" ON "ResellerOnboardingEvent"("accountId", "createdAt");

-- CreateIndex
CREATE INDEX "ResellerEmailCode_accountId_purpose_createdAt_idx" ON "ResellerEmailCode"("accountId", "purpose", "createdAt");

-- AddForeignKey
ALTER TABLE "ResellerComplianceCheck" ADD CONSTRAINT "ResellerComplianceCheck_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ResellerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerOnboardingEvent" ADD CONSTRAINT "ResellerOnboardingEvent_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ResellerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerEmailCode" ADD CONSTRAINT "ResellerEmailCode_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ResellerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

