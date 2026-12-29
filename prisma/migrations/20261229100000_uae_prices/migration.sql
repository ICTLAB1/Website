-- The UAE site's own dirham prices, kept apart from the rupee catalogue, and the history of every change to them.
CREATE TABLE "UaePrice" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "listFils" INTEGER NOT NULL,
    "saleFils" INTEGER,
    "vatPercent" INTEGER NOT NULL DEFAULT 5,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UaePrice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UaePrice_variantId_key" ON "UaePrice"("variantId");

ALTER TABLE "UaePrice" ADD CONSTRAINT "UaePrice_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "UaePriceChange" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "fromFils" INTEGER,
    "toFils" INTEGER NOT NULL,
    "saleFils" INTEGER,
    "vatPercent" INTEGER NOT NULL,
    "changedById" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UaePriceChange_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "UaePriceChange_variantId_changedAt_idx" ON "UaePriceChange"("variantId", "changedAt");
