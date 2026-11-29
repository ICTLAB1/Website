-- Reseller panel, complete: fulfilment channels, change requests and tax invoices. Additive only.
-- CreateEnum
CREATE TYPE "FulfilmentChannel" AS ENUM ('MANUAL', 'PARTNER_CENTER', 'INGRAM', 'SAVEX');

-- CreateEnum
CREATE TYPE "ResellerChangeKind" AS ENUM ('REDUCE_SEATS', 'CANCEL', 'RENEW', 'OTHER');

-- CreateEnum
CREATE TYPE "ResellerChangeStatus" AS ENUM ('OPEN', 'DONE', 'REJECTED');

-- AlterTable
ALTER TABLE "ResellerOrder" ADD COLUMN     "channel" "FulfilmentChannel" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "channelOrderRef" TEXT;

-- AlterTable
ALTER TABLE "ResellerOrderLine" ADD COLUMN     "costUnitMinor" INTEGER;

-- CreateTable
CREATE TABLE "ResellerChangeRequest" (
    "id" TEXT NOT NULL,
    "resellerId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "lineId" TEXT NOT NULL,
    "kind" "ResellerChangeKind" NOT NULL,
    "seats" INTEGER,
    "note" TEXT,
    "status" "ResellerChangeStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "requestedByUserId" TEXT NOT NULL,
    "resolvedByUserId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResellerChangeRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerInvoice" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "resellerId" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "subtotalMinor" INTEGER NOT NULL,
    "taxMinor" INTEGER NOT NULL,
    "totalMinor" INTEGER NOT NULL,
    "buyerGstin" TEXT,
    "supplierGstin" TEXT,

    CONSTRAINT "ResellerInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResellerInvoiceCounter" (
    "financialYear" TEXT NOT NULL,
    "last" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ResellerInvoiceCounter_pkey" PRIMARY KEY ("financialYear")
);

-- CreateIndex
CREATE INDEX "ResellerChangeRequest_resellerId_createdAt_idx" ON "ResellerChangeRequest"("resellerId", "createdAt");

-- CreateIndex
CREATE INDEX "ResellerChangeRequest_status_createdAt_idx" ON "ResellerChangeRequest"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResellerInvoice_number_key" ON "ResellerInvoice"("number");

-- CreateIndex
CREATE UNIQUE INDEX "ResellerInvoice_orderId_key" ON "ResellerInvoice"("orderId");

-- CreateIndex
CREATE INDEX "ResellerInvoice_resellerId_issuedAt_idx" ON "ResellerInvoice"("resellerId", "issuedAt");

-- AddForeignKey
ALTER TABLE "ResellerChangeRequest" ADD CONSTRAINT "ResellerChangeRequest_resellerId_fkey" FOREIGN KEY ("resellerId") REFERENCES "ResellerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerChangeRequest" ADD CONSTRAINT "ResellerChangeRequest_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ResellerOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerChangeRequest" ADD CONSTRAINT "ResellerChangeRequest_lineId_fkey" FOREIGN KEY ("lineId") REFERENCES "ResellerOrderLine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerInvoice" ADD CONSTRAINT "ResellerInvoice_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ResellerOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResellerInvoice" ADD CONSTRAINT "ResellerInvoice_resellerId_fkey" FOREIGN KEY ("resellerId") REFERENCES "ResellerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

