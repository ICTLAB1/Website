import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { LICENCE_CHECKS } from "@/lib/content/genuine-licences";
import { isUae } from "@/lib/region-server";
import { regionalMetadata } from "@/lib/regional-metadata";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(
    buildMetadata({
      title: "How to confirm your software licence is genuine",
      description:
        "Check your Microsoft 365, Microsoft volume licensing, Adobe and Autodesk licences yourself, in the publisher's own admin console, with links to the official help pages.",
      path: "/genuine-licences",
    }),
  );
}

/** Explains how a buyer confirms a licence for themselves, with links to publishers' official help only. India site only. */
export default async function GenuineLicencesPage() {
  if (await isUae()) notFound();
  return (
    <div className="container-page pb-16">
      <Breadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Genuine licences" }]}
      />
      <header className="max-w-3xl">
        <h1 className="text-3xl leading-tight sm:text-[2.4rem]">
          How to confirm your licence is genuine
        </h1>
        <p className="mt-4 text-[18.5px] leading-relaxed text-ink-700">
          You should not have to take our word for it. Each publisher gives its
          customers a place to see the licences their organisation holds. After
          an order, sign in there and check that what we supplied is what you
          see. The links below go to the publishers&apos; own help pages.
        </p>
      </header>
      <div className="mt-8 space-y-6">
        {LICENCE_CHECKS.map((check) => (
          <section
            key={check.id}
            id={check.id}
            className="max-w-3xl rounded-(--radius-lg) border border-line bg-white p-6"
          >
            <h2 className="text-[1.3rem] font-bold text-graphite-900">
              {check.publisher}
            </h2>
            <p className="mt-1 text-meta font-semibold text-accent-700">
              Check it in: {check.where}
            </p>
            {check.summary.map((line) => (
              <p
                key={line}
                className="mt-3 text-[16.5px] leading-relaxed text-ink-700"
              >
                {line}
              </p>
            ))}
            <ul className="mt-4 list-disc space-y-1 pl-5 text-[16.5px]">
              {check.links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-700 underline underline-offset-2"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-8 max-w-3xl text-[16.5px] text-ink-700">
        If something you see does not match your order, tell us straight away
        and we will look into it with you.
      </p>
      <div className="mt-4">
        <ButtonLink href="/contact">Contact us</ButtonLink>
      </div>
    </div>
  );
}
