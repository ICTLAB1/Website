import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { googleReviewHref } from "@/lib/office-map";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Review TechZoid on Google",
  description: "Thank you for choosing TechZoid. Tell other businesses how your order went by leaving a Google review.",
  path: "/review",
  noIndex: true,
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

/**
 * The page the sales team sends to a customer after a delivery. It is not linked from the site and is
 * kept out of search (`noIndex`), because it only makes sense to somebody who has just bought.
 *
 * The button goes to the direct Google review link when `GOOGLE_REVIEW_URL` (src/lib/office-map.ts) has
 * been filled in, and to the business's Google listing until then.
 */
export default function ReviewPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col justify-center py-16">
      <div className="mx-auto max-w-2xl text-center">
        <span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-shop-green-600/10 text-shop-green-700">
          <svg width="28" height="28" viewBox="0 0 20 20" fill="currentColor">
            <path d="M8.2 13.6 4.6 10l1.3-1.3 2.3 2.3 5.9-5.9L15.4 6z" />
          </svg>
        </span>
        <h1 className="mt-6 text-3xl sm:text-[2.25rem]">Thank you for choosing TechZoid</h1>
        <p className="mt-6 text-[16.5px] leading-relaxed text-ink-600">
          We hope your order arrived as planned and your team is up and running. If it did, a short Google review helps other businesses
          decide, and tells our team what we got right. It takes about a minute.
        </p>
        <div className="mt-8">
          <ButtonLink href={googleReviewHref()} size="lg" target="_blank" rel="noopener noreferrer">
            Leave a Google review
          </ButtonLink>
        </div>
        <p className="mt-6 text-[14px] leading-relaxed text-ink-500">
          Something not right with your order? Please tell us first at{" "}
          <Link href="/contact" className="font-medium text-accent-700 underline underline-offset-2">
            our contact page
          </Link>{" "}
          so we can put it right.
        </p>
      </div>
    </div>
  );
}
