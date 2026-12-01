-- CreateTable
CREATE TABLE "CrmQuotation" (
    "id" TEXT NOT NULL,
    "crmQuoteId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "issuedOn" TEXT,
    "validUntil" TEXT,
    "subject" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "taxType" TEXT,
    "referenceNo" TEXT,
    "paymentTerms" TEXT,
    "deliveryTerms" TEXT,
    "preparedBy" TEXT,
    "intro" TEXT,
    "footer" TEXT,
    "terms" JSONB NOT NULL DEFAULT '[]',
    "items" JSONB NOT NULL DEFAULT '[]',
    "taxableMinor" INTEGER NOT NULL DEFAULT 0,
    "taxMinor" INTEGER NOT NULL DEFAULT 0,
    "totalMinor" INTEGER NOT NULL DEFAULT 0,
    "customerEmail" TEXT,
    "customerCompany" TEXT,
    "enquiryId" TEXT,
    "userId" TEXT,
    "companyId" TEXT,
    "crmUpdatedAt" TIMESTAMP(3) NOT NULL,
    "withdrawnAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CrmQuotation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CrmQuotation_crmQuoteId_key" ON "CrmQuotation"("crmQuoteId");

-- CreateIndex
CREATE INDEX "CrmQuotation_enquiryId_idx" ON "CrmQuotation"("enquiryId");

-- CreateIndex
CREATE INDEX "CrmQuotation_userId_idx" ON "CrmQuotation"("userId");

-- CreateIndex
CREATE INDEX "CrmQuotation_companyId_idx" ON "CrmQuotation"("companyId");

-- AddForeignKey
ALTER TABLE "CrmQuotation" ADD CONSTRAINT "CrmQuotation_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrmQuotation" ADD CONSTRAINT "CrmQuotation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrmQuotation" ADD CONSTRAINT "CrmQuotation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

