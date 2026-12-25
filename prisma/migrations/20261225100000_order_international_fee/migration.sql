-- Overseas card checkout: the international payment processing fee is stored beside the order total
-- (already included in it), and the buyer's country. Both default to "none" for every existing order.
ALTER TABLE "Order"
  ADD COLUMN "feeMinor" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "country" TEXT;
