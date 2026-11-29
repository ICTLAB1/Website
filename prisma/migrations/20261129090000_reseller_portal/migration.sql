-- Reseller portal, phase 1. Additive only: new enums and tables, plus a foreign key from the new ResellerAccount to the existing Company. No existing column, row or constraint changes.
-- CreateEnum
CREATE TYPE "ResellerStatus" AS ENUM ('APPLIED', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "ResellerOrderStatus" AS ENUM ('PLACED', 'SUBMITTED', 'PROVISIONED', 'NEEDS_ATTENTION', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ResellerLedgerKind" AS ENUM ('ORDER', 'REVERSAL', 'PAYMENT', 'ADJUSTMENT');

-- CreateTable
CREATE TABLE "ResellerTier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "discountBps" INTEGER NOT NULL DEFAULT 0,
    "displayOrder" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResellerTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerAccount" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "status" "ResellerStatus" NOT NULL DEFAULT 'APPLIED',
    "tierId" TEXT,
    "creditLimitMinor" INTEGER NOT NULL DEFAULT 0,
    "applicantUserId" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT,
    "businessNote" TEXT,
    "agreementVersion" TEXT,
    "agreementAcceptedAt" TIMESTAMP(3),
    "kycNotes" TEXT,
    "decisionNote" TEXT,
    "decidedAt" TIMESTAMP(3),
    "decidedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResellerAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerCustomer" (
    "id" TEXT NOT NULL,
    "resellerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tenantDomain" TEXT NOT NULL,
    "gstin" TEXT,
    "contactName" TEXT,
    "contactEmail" TEXT,
    "agreementAcceptedAt" TIMESTAMP(3),
    "agreementAcceptedBy" TEXT,
    "notes" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResellerCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerOrder" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "resellerId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "status" "ResellerOrderStatus" NOT NULL DEFAULT 'PLACED',
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "tierDiscountBps" INTEGER NOT NULL DEFAULT 0,
    "subtotalMinor" INTEGER NOT NULL DEFAULT 0,
    "taxMinor" INTEGER NOT NULL DEFAULT 0,
    "totalMinor" INTEGER NOT NULL DEFAULT 0,
    "placedByUserId" TEXT NOT NULL,
    "note" TEXT,
    "internalNote" TEXT,
    "placedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "provisionedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResellerOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerOrderLine" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT,
    "variantId" TEXT,
    "productName" TEXT NOT NULL,
    "variantName" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "seats" INTEGER NOT NULL,
    "listUnitMinor" INTEGER NOT NULL,
    "unitMinor" INTEGER NOT NULL,
    "lineMinor" INTEGER NOT NULL,
    "gstRatePercent" INTEGER NOT NULL DEFAULT 18,
    "subscriptionRef" TEXT,
    "renewsAt" TIMESTAMP(3),

    CONSTRAINT "ResellerOrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerOrderEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "ResellerOrderStatus",
    "message" TEXT NOT NULL,
    "actorUserId" TEXT,
    "actorKind" TEXT NOT NULL DEFAULT 'system',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerOrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerLedgerEntry" (
    "id" TEXT NOT NULL,
    "resellerId" TEXT NOT NULL,
    "kind" "ResellerLedgerKind" NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "reference" TEXT,
    "orderId" TEXT,
    "note" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResellerTier_name_key" ON "ResellerTier"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ResellerAccount_companyId_key" ON "ResellerAccount"("companyId");

-- CreateIndex
CREATE INDEX "ResellerAccount_status_idx" ON "ResellerAccount"("status");

-- CreateIndex
CREATE INDEX "ResellerCustomer_resellerId_idx" ON "ResellerCustomer"("resellerId");

-- CreateIndex
CREATE UNIQUE INDEX "ResellerCustomer_resellerId_tenantDomain_key" ON "ResellerCustomer"("resellerId", "tenantDomain");

-- CreateIndex
CREATE UNIQUE INDEX "ResellerOrder_reference_key" ON "ResellerOrder"("reference");

-- CreateIndex
CREATE INDEX "ResellerOrder_resellerId_placedAt_idx" ON "ResellerOrder"("resellerId", "placedAt");

-- CreateIndex
CREATE INDEX "ResellerOrder_status_placedAt_idx" ON "ResellerOrder"("status", "placedAt");

-- CreateIndex
CREATE INDEX "ResellerOrderLine_orderId_idx" ON "ResellerOrderLine"("orderId");

-- CreateIndex
CREATE INDEX "ResellerOrderEvent_orderId_createdAt_idx" ON "ResellerOrderEvent"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "ResellerLedgerEntry_resellerId_createdAt_idx" ON "ResellerLedgerEntry"("resellerId", "createdAt");

-- AddForeignKey
ALTER TABLE "ResellerAccount" ADD CONSTRAINT "ResellerAccount_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerAccount" ADD CONSTRAINT "ResellerAccount_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "ResellerTier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerCustomer" ADD CONSTRAINT "ResellerCustomer_resellerId_fkey" FOREIGN KEY ("resellerId") REFERENCES "ResellerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerOrder" ADD CONSTRAINT "ResellerOrder_resellerId_fkey" FOREIGN KEY ("resellerId") REFERENCES "ResellerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerOrder" ADD CONSTRAINT "ResellerOrder_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "ResellerCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerOrderLine" ADD CONSTRAINT "ResellerOrderLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ResellerOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerOrderEvent" ADD CONSTRAINT "ResellerOrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ResellerOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerLedgerEntry" ADD CONSTRAINT "ResellerLedgerEntry_resellerId_fkey" FOREIGN KEY ("resellerId") REFERENCES "ResellerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

