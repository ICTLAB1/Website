import "server-only";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { isValidGstin, normaliseGstin } from "@/lib/gstin";
import {
  lookupGstin,
  type GstinDetails,
  type GstinLookup,
} from "@/lib/gstin-lookup";

/**
 * GST lookups, remembered for 30 days.
 *
 * The provider is paid per call and slow, and a GSTIN is typed more than once: into a quote form,
 * then the account, then again by a colleague. So a good answer is stored and reused until it is
 * 30 days old.
 *
 * Only answers are stored. An unreachable or refused provider, a malformed number and a "not
 * found" are never cached: remembering an outage for a month would turn one bad afternoon into a
 * month of forms that cannot fill themselves in.
 *
 * A database that cannot be read or written never stops the lookup: the cache is an optimisation,
 * so its failure degrades to a direct call.
 */

export const GSTIN_CACHE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type CachedGstinLookup = GstinLookup & { cached?: boolean };

/** Whatever was stored, if it is still inside its 30 days. Never calls the provider. */
export async function cachedGstinDetails(
  entered: string,
  now = new Date(),
): Promise<GstinDetails | null> {
  const gstin = normaliseGstin(entered);
  if (!gstin) return null;
  try {
    const row = await prisma.gstinLookupCache.findUnique({ where: { gstin } });
    if (!row || row.expiresAt.getTime() <= now.getTime()) return null;
    const details = row.details as GstinDetails | null;
    return details && details.gstin === gstin ? details : null;
  } catch (error) {
    logger.warn("gstin_cache_unreadable", {
      message:
        error instanceof Error ? error.message.split("\n")[0] : String(error),
    });
    return null;
  }
}

export async function lookupGstinCached(
  entered: string,
  now = new Date(),
  options: {
    /** Asked just before a paid call is made; false refuses it. Cached answers skip it. */ allow?: () => boolean;
  } = {},
): Promise<CachedGstinLookup> {
  const gstin = normaliseGstin(entered);
  if (!gstin || !isValidGstin(gstin)) return { ok: false, reason: "malformed" };

  const hitDetails = await cachedGstinDetails(gstin, now);
  if (hitDetails) return { ok: true, details: hitDetails, cached: true };

  if (options.allow && !options.allow())
    return { ok: false, reason: "refused" };

  const result = await lookupGstin(gstin);
  if (!result.ok) return result;

  try {
    const expiresAt = new Date(now.getTime() + GSTIN_CACHE_DAYS * DAY_MS);
    const details = JSON.parse(JSON.stringify(result.details));
    await prisma.gstinLookupCache.upsert({
      where: { gstin },
      create: { gstin, details, fetchedAt: now, expiresAt },
      update: { details, fetchedAt: now, expiresAt },
    });
  } catch (error) {
    logger.warn("gstin_cache_unwritable", {
      message:
        error instanceof Error ? error.message.split("\n")[0] : String(error),
    });
  }
  return { ...result, cached: false };
}
