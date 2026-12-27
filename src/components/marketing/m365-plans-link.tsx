import { regionForRender } from "@/lib/region-server";
import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Where to find the one page that compares every Microsoft 365 plan.
 *
 * Shown on every Microsoft 365 product page, on the Microsoft hubs and on the Microsoft 365 guides,
 * so the page that is meant to rank for "Microsoft 365 plans" and "Microsoft 365 price" has a
 * descriptive link from each page about one plan or one question. The anchor says what the page is.
 */
export const M365_PLANS_PATH = "/microsoft-365-business-plans-and-pricing";

/** Pages whose address says they are about Microsoft 365 (or the way it is bought). */
const M365_GUIDE = /microsoft-365|office-365|microsoft-csp|csp-vs-enterprise|what-a-microsoft-csp/;

export function isM365Product(slug: string): boolean {
  return /^(microsoft-365|office-365)-/.test(slug);
}

export function isM365Guide(slug: string): boolean {
  return M365_GUIDE.test(slug);
}

export function M365PlansLink({ className }: { className?: string }) {
  // The plans page is the Indian site's rupee comparison; the UAE site does not have it.
  if (regionForRender() === "AE") return null;
  return (
    <p className={cn("text-[16.5px] leading-relaxed text-ink-700", className)}>
      Choosing between plans?{" "}
      <Link href={M365_PLANS_PATH} className="font-medium text-accent-700 underline underline-offset-2 hover:text-accent-800">
        Compare Microsoft 365 Business plans
      </Link>{" "}
      sets every plan side by side: what it includes, who it suits and the price per user.
    </p>
  );
}
