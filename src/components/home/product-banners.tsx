import Image from "next/image";
import Link from "next/link";

/**
 * Two wide product banners on the home page, each a single link to its product page.
 *
 * The artwork is the business's own, supplied as finished banners; the pictures in them are
 * illustrative and the alt text says what the banner advertises, nothing about who is shown.
 */
const BANNERS = [
  {
    href: "/products/microsoft-365-business-standard",
    src: "/images/promo/microsoft-365-business-standard-banner.webp",
    alt: "Microsoft 365 Business Standard: desktop and mobile Office apps, business email, 1 TB OneDrive, Teams. Get a quote.",
  },
  {
    href: "/products/microsoft-365-business-premium",
    src: "/images/promo/microsoft-365-business-premium-banner.webp",
    alt: "Microsoft 365 Business Premium: Office apps plus Defender, Entra ID, Intune and Purview for security and device management.",
  },
] as const;

export function ProductBanners() {
  return (
    <section aria-label="Microsoft 365 for business" className="container-page py-4 lg:py-6">
      <ul className="grid gap-4 lg:grid-cols-2">
        {BANNERS.map((banner) => (
          <li key={banner.href}>
            <Link
              href={banner.href}
              className="tile-hover group block overflow-hidden rounded-(--radius-lg) border border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700"
            >
              <Image
                src={banner.src}
                alt={banner.alt}
                width={1600}
                height={534}
                sizes="(min-width: 1024px) 46vw, 92vw"
                className="tile-img h-auto w-full"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
