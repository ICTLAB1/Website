import Link from "next/link";
import type { ReactNode } from "react";

import type { ProductDepth } from "@/lib/content/product-depth";

/** `[label](/path)` becomes a site link; nothing else in the text is interpreted. */
function linked(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(/\[([^\]]+)\]\((\/[^)\s]*)\)/g)) {
    const at = match.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      <Link key={`${at}-${match[2]}`} href={match[2]!} className="text-accent-700 underline underline-offset-2 hover:text-accent-800">
        {match[1]}
      </Link>,
    );
    last = at + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/**
 * The part of a product page that says something about this product and no other.
 *
 * Every sentence comes from the entry in `lib/content/product-depth.ts`, which holds facts taken
 * from the publisher's own product page (its address is kept beside them) or already held in the
 * catalogue. The "how you buy it" paragraph is the only generated one, and it states the licence
 * and the price exactly as the catalogue has them.
 */
export function ProductDepthSection({
  name,
  depth,
  buyLine,
}: {
  name: string;
  depth: ProductDepth;
  /** The catalogue's own statement of licence and price, e.g. "a one-year named-user subscription, quoted on request". */
  buyLine: string;
}) {
  return (
    <section aria-labelledby="product-depth" className="mt-14 max-w-3xl">
      <h2 id="product-depth" className="text-[1.5rem] font-semibold text-graphite-900">
        {depth.heading ?? `About ${name}`}
      </h2>
      <p className="mt-3 text-[16.5px] leading-relaxed text-ink-700">{linked(depth.what)}</p>

      <h3 className="mt-6 text-[1.1rem] font-semibold text-graphite-900">{depth.includesHeading ?? "What it covers"}</h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[16.5px] leading-relaxed text-ink-700">
        {depth.includes.map((item) => (
          <li key={item}>{linked(item)}</li>
        ))}
      </ul>

      <h3 className="mt-6 text-[1.1rem] font-semibold text-graphite-900">Who it suits</h3>
      <p className="mt-2 text-[16.5px] leading-relaxed text-ink-700">{linked(depth.suits)}</p>

      <h3 className="mt-6 text-[1.1rem] font-semibold text-graphite-900">How it compares</h3>
      <p className="mt-2 text-[16.5px] leading-relaxed text-ink-700">{linked(depth.compare)}</p>

      <h3 className="mt-6 text-[1.1rem] font-semibold text-graphite-900">How you buy it from us</h3>
      <p className="mt-2 text-[16.5px] leading-relaxed text-ink-700">
        {linked(`${name} is sold as ${buyLine}. ${depth.buying}`)}
      </p>
      <p className="mt-4 text-[16.5px] text-ink-700">
        <Link href="#quote" className="font-medium text-accent-700 underline underline-offset-2 hover:text-accent-800">
          Get a written quote for {name}
        </Link>
      </p>
      <p className="mt-3 text-[13px] text-ink-500">
        {depth.sourceUrl ? (
          <>
            Product details paraphrased from{" "}
            <a href={depth.sourceUrl} rel="noopener noreferrer" target="_blank" className="underline underline-offset-2">
              the publisher&rsquo;s product page
            </a>
            .
          </>
        ) : (
          "Build details taken from the build list held in our own catalogue."
        )}
      </p>
    </section>
  );
}
