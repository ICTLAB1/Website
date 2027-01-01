-- 30-day cache of GST registry lookups.
CREATE TABLE "GstinLookupCache" (
    "gstin" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GstinLookupCache_pkey" PRIMARY KEY ("gstin")
);

CREATE INDEX "GstinLookupCache_expiresAt_idx" ON "GstinLookupCache"("expiresAt");
