-- Reseller onboarding detail and international resellers: country, billing currency, tax mode, tax ID, contacts, trade references. Additive only.
-- CreateEnum
CREATE TYPE "ResellerTaxMode" AS ENUM ('INDIAN_GST', 'ZERO_RATED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ResellerKycKind" ADD VALUE 'TAX_REGISTRATION';
ALTER TYPE "ResellerKycKind" ADD VALUE 'ADDRESS_PROOF';
ALTER TYPE "ResellerKycKind" ADD VALUE 'SIGNATORY_ID';
ALTER TYPE "ResellerKycKind" ADD VALUE 'BANK_LETTER';

-- AlterTable
ALTER TABLE "ResellerAccount" ADD COLUMN     "annualTurnoverBand" TEXT,
ADD COLUMN     "billingAddress" TEXT,
ADD COLUMN     "billingCurrency" TEXT NOT NULL DEFAULT 'INR',
ADD COLUMN     "complianceAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "country" TEXT NOT NULL DEFAULT 'IN',
ADD COLUMN     "currentMicrosoftSeats" INTEGER,
ADD COLUMN     "customerSegments" TEXT,
ADD COLUMN     "entityType" TEXT,
ADD COLUMN     "financeContactEmail" TEXT,
ADD COLUMN     "financeContactName" TEXT,
ADD COLUMN     "hearAboutUs" TEXT,
ADD COLUMN     "incorporatedOn" TIMESTAMP(3),
ADD COLUMN     "otherVendors" TEXT,
ADD COLUMN     "references" JSONB,
ADD COLUMN     "regionsServed" TEXT,
ADD COLUMN     "registrationNumber" TEXT,
ADD COLUMN     "requestedCreditMinor" INTEGER,
ADD COLUMN     "requestedPaymentTerms" TEXT,
ADD COLUMN     "signatoryName" TEXT,
ADD COLUMN     "signatoryTitle" TEXT,
ADD COLUMN     "taxId" TEXT,
ADD COLUMN     "taxIdType" TEXT,
ADD COLUMN     "taxMode" "ResellerTaxMode" NOT NULL DEFAULT 'INDIAN_GST',
ADD COLUMN     "technicalContactEmail" TEXT,
ADD COLUMN     "technicalContactName" TEXT;

-- AlterTable
ALTER TABLE "ResellerCustomer" ADD COLUMN     "country" TEXT NOT NULL DEFAULT 'IN';

-- AlterTable
ALTER TABLE "ResellerInvite" ADD COLUMN     "billingCurrency" TEXT NOT NULL DEFAULT 'INR';

-- AlterTable
ALTER TABLE "ResellerOrder" ADD COLUMN     "fxRatePaise" INTEGER;

