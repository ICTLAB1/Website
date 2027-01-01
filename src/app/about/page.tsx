import type { Metadata } from "next";
import { CmsPage, cmsMetadata } from "@/lib/cms-route";
import { regionalMetadata } from "@/lib/regional-metadata";
import { SinceLine } from "@/components/trust/since-line";
import { TeamSection } from "@/components/trust/team-section";

/** Content lives in the CMS under the "about" slug. */
async function generateMetadataIndia(): Promise<Metadata> {
  return cmsMetadata("about", "/about");
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

export default async function Page() {
  return (
    <>
      <CmsPage slug="about" />
      {/* Hidden until a year is set and team members are published in the admin panel. */}
      <div className="container-page"><SinceLine className="text-ink-700" /></div>
      <TeamSection />
    </>
  );
}
