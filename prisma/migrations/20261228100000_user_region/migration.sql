-- Which site an account belongs to: "IN" (techzoidtechnologies.com) or "AE" (techzoid.ae). Every existing
-- account is an Indian-site account. A site signs in only its own accounts.
ALTER TABLE "User" ADD COLUMN "region" TEXT NOT NULL DEFAULT 'IN';
