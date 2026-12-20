import { safeBrandLogo } from "@/lib/brand-logo";

/**
 * The stopgap picture for a product that has no photograph and no illustration of its form factor:
 * a plain card with the publisher's logo and the product's name under it.
 *
 * The logo is contained and never cropped. A publisher with no logo on file shows its name, large, in the
 * same place - the name is a fact, not an approximation of artwork, and this business does not hold
 * every publisher's logo. The product name is printed on the card so a grid of these cards can be read at
 * a glance; it is hidden from assistive technology because the logo's alt text already says it
 * ("Catalyst 9300 switch - Cisco logo"), and reading it twice helps nobody.
 *
 * The frame is the same size as `ProductPhoto`'s, so a grid of mixed cards keeps its rhythm. A real
 * photograph, or a form-factor illustration, always takes this card's place: callers use it only
 * when there is neither.
 */
export function BrandLogoFrame({
  brandName,
  logoUrl,
  productName,
  ratio = "4/3",
}: {
  brandName: string;
  logoUrl: string | null | undefined;
  /** The product this card stands in for. Printed on the card and used in the logo's alt text. */
  productName?: string;
  /** "fill" takes the size of a box the caller already draws (a card with its own border and height). */
  ratio?: "4/3" | "16/10" | "fill";
}) {
  const logo = safeBrandLogo(logoUrl);
  const fill = ratio === "fill";
  const frame = fill ? "h-full" : ratio === "16/10" ? "aspect-[16/10] rounded-(--radius-md) border border-line p-5" : "aspect-[4/3] rounded-(--radius-md) border border-line p-5";
  const large = ratio === "16/10";
  return (
    <div className={`${frame} flex w-full flex-col items-center justify-center gap-2 overflow-hidden bg-white ${fill ? "px-3 py-1" : ""}`}>
      {logo ? (
        <div className={`flex w-full items-center justify-center ${productName ? (large ? "h-1/2" : "h-[48%]") : "h-full"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logo}
            alt={productName ? `${productName} - ${brandName} logo` : `${brandName} logo`}
            width={160}
            height={80}
            className="h-auto w-auto max-h-full max-w-[72%] object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : (
        <span className={`text-center font-bold tracking-wide text-graphite-900 ${productName ? "text-2xl" : "text-4xl"}`}>{brandName}</span>
      )}
      {productName ? (
        <p
          aria-hidden={logo ? "true" : undefined}
          className={`line-clamp-3 w-full text-center font-semibold leading-snug text-graphite-800 ${large ? "text-[17px]" : "text-[14.5px]"} ${fill ? "!text-[13.5px] line-clamp-2" : ""}`}
        >
          {productName}
        </p>
      ) : null}
    </div>
  );
}
