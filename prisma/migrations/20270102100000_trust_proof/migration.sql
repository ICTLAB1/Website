-- Settings for the Google rating badge and the "Since" line; both hidden until entered.
ALTER TABLE "SiteSettings" ADD COLUMN "googleRatingTenths" INTEGER;
ALTER TABLE "SiteSettings" ADD COLUMN "googleReviewCount" INTEGER;
ALTER TABLE "SiteSettings" ADD COLUMN "foundedYear" INTEGER;

CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "certifications" TEXT[],
    "photoUrl" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TeamMember_published_displayOrder_idx" ON "TeamMember"("published", "displayOrder");

CREATE TABLE "CaseStudy" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "supplied" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "consentOn" TIMESTAMP(3),
    "consentNote" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CaseStudy_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CaseStudy_slug_key" ON "CaseStudy"("slug");
CREATE INDEX "CaseStudy_published_displayOrder_idx" ON "CaseStudy"("published", "displayOrder");

-- The permission flag for customer logos. Logos already published stay published: they are marked as permitted.
ALTER TABLE "ClientLogo" ADD COLUMN "permissionReceived" BOOLEAN NOT NULL DEFAULT false;
UPDATE "ClientLogo" SET "permissionReceived" = true WHERE "published" = true;
