import { Testimonials } from "@/components/reviews/testimonials";
import { testimonialsFor } from "@/lib/testimonials";

/**
 * "What customers say", from `src/data/testimonials.ts`. Only quotes with the
 * customer's permission confirmed, and only those for this product or brand.
 * With none, it renders nothing at all: no heading, no empty box.
 */
export function CustomerSay({
  productSlug,
  brandSlug,
  className,
}: {
  productSlug?: string | null;
  brandSlug?: string | null;
  className?: string;
}) {
  const items = testimonialsFor({ productSlug, brandSlug });
  if (items.length === 0) return null;
  return (
    <section className={className ?? "container-page py-14"}>
      <Testimonials items={items} heading="What customers say" description="Shared with the customer's permission." />
    </section>
  );
}
