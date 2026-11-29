-- Versioned reseller terms and conditions and a record of each acceptance. Additive only.
-- CreateEnum
CREATE TYPE "ResellerTermsStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED');

-- CreateTable
CREATE TABLE "ResellerTerms" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "ResellerTermsStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "publishedByUserId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResellerTerms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerTermsAcceptance" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "termsId" TEXT NOT NULL,
    "termsVersion" TEXT NOT NULL,
    "bodyDigest" TEXT NOT NULL,
    "acceptedByUserId" TEXT NOT NULL,
    "signedName" TEXT NOT NULL,
    "signedTitle" TEXT NOT NULL,
    "ipHash" TEXT,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerTermsAcceptance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResellerTerms_version_key" ON "ResellerTerms"("version");

-- CreateIndex
CREATE INDEX "ResellerTermsAcceptance_accountId_acceptedAt_idx" ON "ResellerTermsAcceptance"("accountId", "acceptedAt");

-- AddForeignKey
ALTER TABLE "ResellerTermsAcceptance" ADD CONSTRAINT "ResellerTermsAcceptance_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ResellerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerTermsAcceptance" ADD CONSTRAINT "ResellerTermsAcceptance_termsId_fkey" FOREIGN KEY ("termsId") REFERENCES "ResellerTerms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

