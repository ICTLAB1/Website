import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { decryptSecret } from "@/lib/secret-box";
import { buildEnvelope, verifySignature, CRM_EVENT_KINDS, type CrmEventKind } from "@/lib/crm/events";
import { clampLimit, formatCursor, parseCursor } from "@/lib/crm/feed";

/**
 * What has happened here since the CRM last looked. The CRM calls this every
 * minute.
 *
 * Authenticated exactly like the inbound route, with the same secret and the
 * same `t=…,v1=…` header, signed over `"<timestamp>.<query string>"` — a GET has
 * no body, and the query string is the only thing a caller chooses. A request
 * that cannot prove it holds the secret gets the same 404 as a URL that does not
 * exist.
 *
 * Read-only: it never marks anything delivered. Delivery status belongs to the
 * push; the pull is a second, independent way to the same events, and the CRM
 * de-duplicates by event id.
 */

export const dynamic = "force-dynamic";

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(request: Request) {
  const settings = await prisma.crmSettings.findUnique({ where: { id: "singleton" } });
  const secret = decryptSecret(settings?.inboundSecret);
  if (!settings?.inboundEnabled || !secret) return notFound();

  const signature = request.headers.get("x-techzoid-signature") ?? request.headers.get("x-crm-signature");
  if (!signature) return notFound();

  const url = new URL(request.url);
  const query = url.search.startsWith("?") ? url.search.slice(1) : url.search;
  if (!verifySignature(query, signature, secret)) {
    logger.warn("crm_feed_bad_signature", {});
    return notFound();
  }

  const after = parseCursor(url.searchParams.get("after"));
  const limit = clampLimit(url.searchParams.get("limit"));

  const rows = await prisma.crmEvent.findMany({
    where: {
      kind: { in: [...CRM_EVENT_KINDS] },
      ...(after
        ? {
            OR: [
              { createdAt: { gt: after.at } },
              { createdAt: after.at, id: { gt: after.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: limit,
  });

  const events = rows.map((row) =>
    buildEnvelope({
      id: row.id,
      kind: row.kind as CrmEventKind,
      occurredAt: row.createdAt,
      entityType: row.entityType,
      entityId: row.entityId,
      data: (row.payload ?? {}) as Record<string, unknown>,
    }),
  );

  const last = rows.at(-1);
  return Response.json(
    {
      events,
      next: last ? formatCursor({ at: last.createdAt, id: last.id }) : (url.searchParams.get("after") ?? null),
      more: rows.length === limit,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
