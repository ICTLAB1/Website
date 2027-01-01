import { Testimonials } from "@/components/reviews/testimonials";
import { publishedTestimonials } from "@/lib/queries/reviews";
import { testimonialsFor } from "@/lib/testimonials";

/**
 * "What customers say", from `src/data/testimonials.ts` and from the admin panel. Only quotes with the
 * customer's permission confirmed, and only those for this product or brand.
 * With none, it renders nothing at all: no heading, no empty box.
 */
export async function CustomerSay({
  productSlug,
  brandSlug,
  className,
}: {
  productSlug?: string | null;
  brandSlug?: string | null;
  className?: string;
}) {
  const fromFile = testimonialsFor({ productSlug, brandSlug });
  // Testimonials entered in the admin panel (each with a recorded consent) for this product's brand.
  const fromAdmin = brandSlug ? (await publishedTestimonials()).filter((row) => row.brand?.slug === brandSlug) : [];
  const seen = new Set(fromAdmin.map((row) => row.quote));
  const items = [...fromAdmin, ...fromFile.filter((row) => !seen.has(row.quote))];
  if (items.length === 0) return null;
  return (
    <section className={className ?? "container-page py-14"}>
      <Testimonials items={items} heading="What customers say" description="Shared with the customer's permission." />
    </section>
  );
}
