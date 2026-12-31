-- Articles written in the UAE admin, shown only on the UAE site.
CREATE TABLE "UaePost" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "tags" TEXT[],
    "status" "PostStatus" NOT NULL DEFAULT 'DRAFT',
    "readMinutes" INTEGER NOT NULL DEFAULT 5,
    "authorId" TEXT,
    "publishedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UaePost_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UaePost_slug_key" ON "UaePost"("slug");
CREATE INDEX "UaePost_status_publishedAt_idx" ON "UaePost"("status", "publishedAt");
