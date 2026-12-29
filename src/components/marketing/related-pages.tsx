import Link from "next/link";

import { inboundLinksFor } from "@/lib/content/inbound-links";
import { uaeLinkable } from "@/lib/region";
import { regionForRender } from "@/lib/region-server";
import { uaeText } from "@/lib/uae-wording";

/** "Related pages": a short list of hand-chosen links with descriptive text. Renders nothing where there are none. */
export function RelatedPages({ path, className }: { path: string; className?: string }) {
  const all = inboundLinksFor(path);
  const onUae = regionForRender() === "AE";
  // A label that only made sense in India ("… price in India") is rewritten for the UAE, or the link is left out.
  const links = onUae
    ? all
        .filter((link) => uaeLinkable(link.href))
        .map((link) => ({ ...link, label: uaeText(link.label, { closer: false }).trim() }))
        .filter((link) => link.label.length > 0)
    : all;
  if (links.length === 0) return null;
  return (
    <section aria-labelledby="related-pages" className={className ?? "mt-12 max-w-3xl"}>
      <h2 id="related-pages" className="text-[1.6rem] font-bold text-graphite-900">
        Related pages
      </h2>
      <ul className="prose-content mt-2 text-[17.5px]">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
