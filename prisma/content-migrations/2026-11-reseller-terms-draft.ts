import type { ContentMigration } from "./types";
import { RESELLER_TERMS_DRAFT } from "./reseller-terms-draft.data";

/**
 * Puts a first draft of the reseller terms in the system, as a DRAFT.
 *
 * It cannot be shown to applicants or accepted: only a published version can,
 * and a version cannot be published while it still contains a [[placeholder]].
 * That is the intended path to launch: counsel reviews and completes it in
 * Admin, Resellers, Terms, and someone with authority publishes it.
 *
 * Only added when no version exists at all, so it never reappears after the
 * business has written or published its own.
 */
export const resellerTermsDraft: ContentMigration = {
  id: "2026-11-reseller-terms-draft",
  describe: "adds a draft of the reseller terms and conditions, unpublished, for legal review",
  async apply(prisma) {
    if ((await prisma.resellerTerms.count()) > 0) return "terms already exist; left alone";
    await prisma.resellerTerms.create({ data: { version: "2026-11-draft-1", title: "Reseller terms and conditions", body: RESELLER_TERMS_DRAFT, status: "DRAFT" } });
    return "added draft 2026-11-draft-1 (not published)";
  },
};
