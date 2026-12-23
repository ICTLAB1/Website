-- A quotation above about 21.4 million rupees (2,147,483,647 paise) did not fit a 32-bit column,
-- so the CRM's delivery of it failed on every retry. Widen the three totals to 64 bits; existing
-- values are unchanged.
ALTER TABLE "CrmQuotation"
  ALTER COLUMN "taxableMinor" SET DATA TYPE BIGINT,
  ALTER COLUMN "taxMinor" SET DATA TYPE BIGINT,
  ALTER COLUMN "totalMinor" SET DATA TYPE BIGINT;
