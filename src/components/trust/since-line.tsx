import { getSiteConfig } from "@/lib/site-config";
import { sinceLabel } from "@/lib/trust";
import { cn } from "@/lib/utils";

/** "Since 2021", read from the one year set in Settings. Hidden until a year is entered. */
export async function SinceLine({ className }: { className?: string }) {
  const config = await getSiteConfig();
  const label = sinceLabel(config.foundedYear);
  if (!label) return null;
  return <p className={cn("text-meta font-semibold", className)}>{label}</p>;
}
