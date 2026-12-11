/**
 * Which product pages are kept away from Google until they have something of their own to say.
 *
 * Search Console reported ninety pages as "Discovered – currently not indexed". Most of the
 * hardware ones are model names with a one-line family label behind them: for a Cisco C800 or a
 * FortiGate 40F the catalogue holds a name, the tier or family the manufacturer files it under, and
 * nothing else — no ports, no throughput, no stored specification. Writing a page's worth of text
 * from that would be padding, and padding is what Google is declining to index.
 *
 * So those pages stay live at the same address, still reachable from their brand page and still
 * quotable, but they ask search engines not to index them (`noindex, follow`) and are left out of
 * the sitemap. A page leaves this list the day its data is supplied: delete the slug here and add
 * the facts to the catalogue. `docs/seo/not-indexed-audit.md` lists what each one is waiting for.
 */
export const HELD_BACK_FROM_SEARCH: ReadonlySet<string> = new Set([
  // Cisco — family label only
  "cisco-asr-920-series-aggregation-services-router",
  "cisco-ata-190-series-analog-telephone-adapters",
  "cisco-business-100-series-access-points",
  "cisco-c800-series",
  "cisco-catalyst-1200-series-switches",
  "cisco-catalyst-9200-series-switches",
  "cisco-catalyst-ir1100-rugged-series-routers",
  "cisco-catalyst-iw9165-rugged-series",
  "cisco-embedded-services-3300-series-switches",
  "cisco-headset-500-series",
  "cisco-ie3500-rugged-series",
  "cisco-industrial-ethernet-1000-series-switches",
  "cisco-ip-phone-8800-series-with-multiplatform-firmware",
  "cisco-network-convergence-system-560-series-routers",
  "cisco-nexus-3550-series",
  "cisco-nexus-9000-series-switches",
  "cisco-secure-firewall-1200-series",
  "cisco-ucs-6400-series-fabric-interconnects",
  "cisco-ucs-6600-series-fabric-interconnects",
  "cisco-wireless-9177-series-access-points",
  // Microsoft — the publisher's pages gave too little that could be verified, or the product is being withdrawn
  "windows-server-cal-device",
  "sharepoint-online-plan-1",
  "microsoft-project-professional-2024",
  // Fortinet — tier or family label only
  "fortinet-fortiap",
  "fortinet-fortigate-1800f",
  "fortinet-fortigate-3000f",
  "fortinet-fortigate-3000g",
  "fortinet-fortigate-3501f",
  "fortinet-fortigate-400f",
  "fortinet-fortigate-40f",
  "fortinet-fortigate-4800f",
  "fortinet-fortigate-7081f",
  "fortinet-fortigate-70g",
  "fortinet-fortigate-900g",
  "fortinet-fortigate-90g",
  "fortinet-fortigate-rugged-50g",
  "fortinet-fortimanager",
  "fortinet-fortiswitch-rugged-112f",
  "fortinet-fortiswitch-rugged-424f",
]);

export function isHeldBackFromSearch(slug: string): boolean {
  return HELD_BACK_FROM_SEARCH.has(slug);
}
