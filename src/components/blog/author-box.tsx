import { regionForRender } from "@/lib/region-server";
import Link from "next/link";

import { currentPartnerBadges } from "@/components/layout/accreditation-strip";

/** The byline credited on every article, and the name used for it in the article's schema. */
export const AUTHOR_NAME = "TechZoid Technologies licensing team";

/**
 * Who wrote the article, in a box under it.
 *
 * The team's credentials are the programme designations the site is currently allowed to show
 * (the same list as the partner badges: a designation appears only while it is confirmed,
 * current and public) followed by the plain fact that it supplies Autodesk licences. Nothing
 * here is a claim the badges do not already make.
 */
export async function AuthorBox() {
  const badges = await currentPartnerBadges();
  const designations = badges.filter((badge) => ["microsoft", "adobe"].includes(badge.slug)).map((badge) => `${badge.name} ${badge.label}`);
  const credentials = [...designations, "Autodesk reseller"];

  return (
    <aside aria-label="About the author" className="mt-10 rounded-(--radius-lg) border border-line bg-surface-muted p-5 sm:p-6">
      <p className="text-label font-semibold uppercase tracking-[0.12em] text-accent-700">Written by</p>
      <p className="mt-1 text-[1.15rem] font-semibold text-graphite-900">{AUTHOR_NAME}</p>
      <p className="mt-1 text-meta text-ink-600">{credentials.join(" · ")}</p>
      <p className="mt-3 text-[16.5px] leading-relaxed text-ink-700">
        The team that prepares TechZoid&apos;s licensing quotations, renewals and tenant set-ups for Microsoft, Adobe and Autodesk
        customers {regionForRender() === "AE" ? "in the UAE and GCC, and invoices every order with UAE VAT from the Ajman Free Zone." : "in India, and invoices every order with GST from New Delhi."}{" "}
        <Link href="/about" className="font-medium text-accent-700 underline underline-offset-2">
          About TechZoid
        </Link>
        .
      </p>
    </aside>
  );
}
