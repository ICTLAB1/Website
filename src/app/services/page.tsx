import { PhotoBackdrop } from "@/components/marketing/page-photo";
import { photoForPath } from "@/lib/page-photos";
import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { SectionHeader } from "@/components/ui/section-header";
import { ButtonLink } from "@/components/ui/button";
import { GetInTouchCard } from "@/components/enquiry/get-in-touch-card";
import { getServices } from "@/lib/queries/content";
import { getSiteConfig } from "@/lib/site-config";
import { buildMetadata } from "@/lib/seo";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Managed IT Services, Cloud & Deployment",
  description:
    "Microsoft 365 deployment, cloud migration, cybersecurity, endpoint management, backup and disaster recovery, helpdesk and software asset management.",
  path: "/services",
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

export default async function ServicesPage() {
  const [services, config] = await Promise.all([getServices(), getSiteConfig()]);

  const grouped = services.reduce<Record<string, typeof services>>(
    (accumulator, service) => {
      const bucket = accumulator[service.category] ?? [];
      bucket.push(service);
      accumulator[service.category] = bucket;
      return accumulator;
    },
    {},
  );

  const photo = photoForPath("/services");

  return (
    <div className="pb-16">
      <div className="container-page">
        <Breadcrumb
          items={[{ label: "Home", href: "/" }, { label: "Services" }]}
        />
      </div>

      <section className="relative isolate overflow-hidden border-y border-line bg-graphite-900">
        {photo ? <PhotoBackdrop photo={photo} /> : null}
        <div className="container-page relative grid gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center lg:py-16">
          <div className="max-w-3xl lg:max-w-2xl">
            <h1 className="text-3xl leading-tight text-white sm:text-[2.5rem]">
              Services that make the licensing worth owning
            </h1>
            <p className="mt-5 text-[17.5px] leading-relaxed text-graphite-200">
              Software delivers nothing until it is deployed, adopted and kept
              running. These engagements cover the work between a purchase order
              and a system your organisation actually relies on.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/contact">Discuss a requirement</ButtonLink>
              <ButtonLink href="/enterprise" variant="onDark">
                Enterprise procurement
              </ButtonLink>
            </div>
          </div>
          <GetInTouchCard subject="Managed IT services" source="services_hero" phone={config.phone.sales} email={config.email.sales} />
        </div>
      </section>

      <div className="container-page py-14">
        {Object.entries(grouped).map(([category, entries]) => (
          <section key={category} className="mb-14 last:mb-0">
            <SectionHeader title={category} as="h2" className="mb-6" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((service) => (
                <Link
                  key={service.slug}
                  href={`/services/${service.slug}`}
                  className="group flex h-full flex-col rounded-(--radius-lg) border border-line bg-white p-5 transition-colors hover:border-graphite-300"
                >
                  <h3 className="text-[16.5px] font-semibold text-graphite-900 group-hover:text-accent-700">
                    {service.name}
                  </h3>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-600">
                    {service.summary}
                  </p>
                  <span className="mt-4 text-[15px] font-medium text-accent-700">
                    Read more <span aria-hidden="true" className="arrow-shift">&rarr;</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
