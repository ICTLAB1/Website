import "server-only";
import { cache } from "react";

import { prisma } from "@/lib/db";
import { cached } from "@/lib/queries/cached";
import { tags } from "@/lib/cache";

/** Published team members, in display order. Nothing is returned until a row is published. */
export const publishedTeam = cache(
  cached(
    async () =>
      prisma.teamMember.findMany({
        where: { published: true, deletedAt: null },
        orderBy: [{ displayOrder: "asc" }, { firstName: "asc" }],
        select: { id: true, firstName: true, role: true, certifications: true, photoUrl: true },
      }),
    ["published-team"],
    [tags.team],
  ),
);

/** Published case studies. A study is shown only with a recorded permission date, as for testimonials. */
export const publishedCaseStudies = cache(
  cached(
    async () =>
      prisma.caseStudy.findMany({
        where: { published: true, consentOn: { not: null }, deletedAt: null },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        select: { id: true, slug: true, title: true, industry: true, problem: true, supplied: true, result: true },
      }),
    ["published-case-studies"],
    [tags.caseStudies],
  ),
);
