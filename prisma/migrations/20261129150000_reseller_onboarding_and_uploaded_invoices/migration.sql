-- Reseller onboarding (draft, info requested, KYC documents, invitations), order messages, and hand-uploaded invoices replacing generated ones.
-- The reseller portal has not shipped, so the invoice table it replaces is empty everywhere.
-- CreateEnum
CREATE TYPE "ResellerKycKind" AS ENUM ('GST_CERTIFICATE', 'PAN', 'INCORPORATION', 'CANCELLED_CHEQUE', 'MICROSOFT_PARTNER', 'OTHER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ResellerStatus" ADD VALUE 'DRAFT';
ALTER TYPE "ResellerStatus" ADD VALUE 'INFO_REQUESTED';

-- DropIndex
DROP INDEX "ResellerInvoice_orderId_key";

-- DropIndex
DROP INDEX "ResellerInvoice_resellerId_issuedAt_idx";

-- AlterTable
ALTER TABLE "ResellerAccount" ADD COLUMN     "expectedMonthlySeats" INTEGER,
ADD COLUMN     "infoRequest" TEXT,
ADD COLUMN     "inviteId" TEXT,
ADD COLUMN     "mpnId" TEXT,
ADD COLUMN     "submittedAt" TIMESTAMP(3),
ADD COLUMN     "tradeName" TEXT,
ADD COLUMN     "website" TEXT,
ADD COLUMN     "yearsInBusiness" INTEGER;

-- AlterTable
ALTER TABLE "ResellerInvoice" DROP COLUMN "buyerGstin",
DROP COLUMN "issuedAt",
DROP COLUMN "subtotalMinor",
DROP COLUMN "supplierGstin",
DROP COLUMN "taxMinor",
DROP COLUMN "totalMinor",
ADD COLUMN     "amountMinor" INTEGER NOT NULL,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "documentRef" TEXT NOT NULL,
ADD COLUMN     "invoiceDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "note" TEXT,
ADD COLUMN     "uploadedByUserId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ResellerOrder" ADD COLUMN     "customerRef" TEXT;

-- DropTable
DROP TABLE "ResellerInvoiceCounter";

-- CreateTable
CREATE TABLE "ResellerKycDocument" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "kind" "ResellerKycKind" NOT NULL,
    "documentRef" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerKycDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerInvite" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "companyName" TEXT,
    "tierId" TEXT,
    "creditLimitMinor" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerOrderMessage" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "authorKind" TEXT NOT NULL,
    "authorUserId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerOrderMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResellerKycDocument_documentRef_key" ON "ResellerKycDocument"("documentRef");

-- CreateIndex
CREATE INDEX "ResellerKycDocument_accountId_idx" ON "ResellerKycDocument"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "ResellerInvite_tokenHash_key" ON "ResellerInvite"("tokenHash");

-- CreateIndex
CREATE INDEX "ResellerInvite_email_idx" ON "ResellerInvite"("email");

-- CreateIndex
CREATE INDEX "ResellerOrderMessage_orderId_createdAt_idx" ON "ResellerOrderMessage"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "ResellerInvoice_resellerId_invoiceDate_idx" ON "ResellerInvoice"("resellerId", "invoiceDate");

-- CreateIndex
CREATE INDEX "ResellerInvoice_orderId_idx" ON "ResellerInvoice"("orderId");

-- AddForeignKey
ALTER TABLE "ResellerKycDocument" ADD CONSTRAINT "ResellerKycDocument_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ResellerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerOrderMessage" ADD CONSTRAINT "ResellerOrderMessage_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ResellerOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

