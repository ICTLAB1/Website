import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth/guards";
import { getCrmQuotationForUser } from "@/lib/queries/crm-quotations";
import { requestPortalLink } from "@/lib/crm/portal-link";

/**
 * Takes a signed-in customer from a quotation here to the same quotation in the
 * sales team's secure portal, where it can be accepted or declined.
 *
 * Scoped by the same rule as the page: a quotation outside this account's
 * organisation is the same "not found" as one that does not exist, so the CRM is
 * never asked about it. On any failure the customer goes back to the quotation
 * with a plain note, never to an error page.
 */

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/account/quotes/crm/${id}`);

  const quotation = await getCrmQuotationForUser(user, id);
  if (!quotation) return new Response("Not found", { status: 404 });

  const url = await requestPortalLink({ crmQuoteId: quotation.crmQuoteId, email: user.email });
  redirect(url ?? `/account/quotes/crm/${id}?portal=unavailable`);
}
