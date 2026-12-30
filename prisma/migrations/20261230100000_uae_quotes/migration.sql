-- Quotations made in the UAE admin, in dirhams, kept apart from the Indian rupee quotations.
CREATE TYPE "UaeQuoteStatus" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'DECLINED', 'EXPIRED');

CREATE TABLE "UaeQuote" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "status" "UaeQuoteStatus" NOT NULL DEFAULT 'DRAFT',
    "enquiryId" TEXT,
    "companyName" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "validUntil" TIMESTAMP(3),
    "paymentTerms" TEXT,
    "notes" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UaeQuote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UaeQuoteItem" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "sku" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitFils" INTEGER NOT NULL,
    "discountFils" INTEGER NOT NULL DEFAULT 0,
    "vatPercent" INTEGER NOT NULL DEFAULT 5,
    CONSTRAINT "UaeQuoteItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UaeQuote_reference_key" ON "UaeQuote"("reference");
CREATE INDEX "UaeQuote_status_createdAt_idx" ON "UaeQuote"("status", "createdAt");
CREATE INDEX "UaeQuote_enquiryId_idx" ON "UaeQuote"("enquiryId");
CREATE INDEX "UaeQuoteItem_quoteId_idx" ON "UaeQuoteItem"("quoteId");

ALTER TABLE "UaeQuote" ADD CONSTRAINT "UaeQuote_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "UaeQuoteItem" ADD CONSTRAINT "UaeQuoteItem_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "UaeQuote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
