-- Renames a reseller application field to match the site wording rule (brands are not described as vendors).
ALTER TABLE "ResellerAccount" RENAME COLUMN "otherVendors" TO "otherBrands";
