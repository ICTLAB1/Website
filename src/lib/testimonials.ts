import { TESTIMONIALS, type Testimonial } from "@/data/testimonials";
import type { TestimonialCard } from "@/components/reviews/testimonials";

/**
 * The customer quotes a page may show. A quote counts only when the customer's
 * permission is confirmed and it has words and a name; it reaches a page only
 * when its product or brand matches that page. Pass a list to test the rules.
 */
export function testimonialsFor(
  match: { productSlug?: string | null; brandSlug?: string | null },
  source: readonly Testimonial[] = TESTIMONIALS,
): TestimonialCard[] {
  return source
    .filter((entry) => entry.permissionConfirmed === true && entry.quote.trim() !== "" && entry.personName.trim() !== "")
    .filter(
      (entry) =>
        (!!match.productSlug && entry.productSlug === match.productSlug) ||
        (!!match.brandSlug && entry.brandSlug === match.brandSlug),
    )
    .map((entry, index) => ({
      id: `${entry.date}-${index}`,
      quote: entry.quote.trim(),
      authorName: entry.personName.trim(),
      authorRole: entry.jobTitle.trim() || null,
      organisation: [entry.company.trim(), entry.city.trim()].filter(Boolean).join(", ") || null,
    }));
}
