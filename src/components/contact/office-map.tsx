import { officeMapLinks } from "@/lib/office-map";

/**
 * The office on a map, with a link for directions and one to the Google Business Profile.
 *
 * A Server Component: nothing here needs the browser. The iframe is lazy, so it costs
 * nothing until it scrolls into view, and it is shown only on the pages whose frame
 * policy allows the map host (see `MAP_PAGES`).
 */
export function OfficeMap({ name, address, className }: { name: string; address: string; className?: string }) {
  const links = officeMapLinks({ name, address });
  return (
    <div className={className}>
      <iframe
        src={links.embed}
        title={`Map of the ${name} office`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="h-72 w-full rounded-(--radius-lg) border border-line sm:h-80"
      />
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-meta">
        <a href={links.directions} target="_blank" rel="noopener" className="font-medium text-accent-700 underline underline-offset-2">
          Get directions
        </a>
        <a href={links.profile} target="_blank" rel="noopener" className="font-medium text-accent-700 underline underline-offset-2">
          View on Google Maps
        </a>
      </p>
    </div>
  );
}
