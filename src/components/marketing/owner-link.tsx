import { uaeLinkable } from "@/lib/region";
import { regionForRender } from "@/lib/region-server";
import Link from "next/link";

import { OWNER_LINKS } from "@/lib/content/owner-links";
import { cn } from "@/lib/utils";

/** The opening sentence that points a page at the page that owns its search, with the search phrase as the link text. */
export function OwnerLink({ path, className }: { path: string; className?: string }) {
  const link = OWNER_LINKS[path];
  if (!link) return null;
  // On the UAE site the owning page may be one that exists only for India: then there is no sentence to show.
  if (regionForRender() === "AE" && !uaeLinkable(link.href)) return null;
  return (
    <p className={cn("text-[17px] leading-relaxed text-ink-700", className)}>
      {link.lead}{" "}
      <Link href={link.href} className="font-medium text-accent-700 underline underline-offset-2">
        {link.phrase}
      </Link>
      {link.tail ?? ""}
    </p>
  );
}
