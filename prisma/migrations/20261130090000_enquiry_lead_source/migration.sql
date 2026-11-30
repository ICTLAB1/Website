-- Where each enquiry came from. Additive and nullable: existing rows stay as they are.
ALTER TABLE "Enquiry"
  ADD COLUMN "leadSourceLabel" TEXT,
  ADD COLUMN "utmSource" TEXT,
  ADD COLUMN "utmMedium" TEXT,
  ADD COLUMN "utmCampaign" TEXT,
  ADD COLUMN "utmTerm" TEXT,
  ADD COLUMN "utmContent" TEXT,
  ADD COLUMN "gclid" TEXT,
  ADD COLUMN "fbclid" TEXT,
  ADD COLUMN "referrer" TEXT,
  ADD COLUMN "landingPage" TEXT,
  ADD COLUMN "firstTouchJson" JSONB;
