import Link from "next/link";

import { ConsentBanner } from "@/components/analytics/consent-banner";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Markdown } from "@/components/markdown";
import { JsonLd, absoluteUrl } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { UAE_LEGAL_UPDATED, type UaeLegalDoc } from "@/lib/content/uae-legal";
import { UAE_CONTACT } from "@/lib/region";
import { formatDate } from "@/lib/utils";

const OTHER_POLICIES = [
  { href: "/terms", label: "Terms and Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund and Cancellation Policy" },
  { href: "/delivery-policy", label: "Shipping and Delivery Policy" },
  { href: "/cookie-policy", label: "Cookie Policy" },
];

/**
 * A legal page of the UAE site. The text is in `lib/content/uae-legal`; the office block is read from the
 * site settings, the same record the footer prints, so the name and address cannot differ from it.
 */
export async function UaeLegalPage({ doc, manageCookies = false }: { doc: UaeLegalDoc; manageCookies?: boolean }) {
  const config = await getSiteConfig();
  const office = config.secondaryEntity;
  const url = absoluteUrl(doc.path);
  return (
    <div className="container-page py-10 lg:py-14">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebPage", name: doc.h1, url, description: doc.description }} />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: doc.h1 }]} />
      <header className="mt-6 max-w-3xl">
        <h1 className="text-3xl leading-tight sm:text-[2.4rem]">{doc.h1}</h1>
        <p className="mt-3 text-meta text-ink-500">
          Last updated <time dateTime={UAE_LEGAL_UPDATED}>{formatDate(new Date(UAE_LEGAL_UPDATED))}</time>
        </p>
        <Markdown authoredForUae body={doc.intro} className="prose-content mt-5" />
      </header>
      <div className="max-w-3xl">
        {doc.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="mt-10 text-[1.35rem] font-bold text-graphite-900">{section.heading}</h2>
            {section.paragraphs?.map((paragraph) => (
              <Markdown authoredForUae key={paragraph.slice(0, 40)} body={paragraph} className="prose-content mt-3" />
            ))}
            {section.bullets ? <Markdown authoredForUae body={section.bullets.map((item) => `- ${item}`).join("\n")} className="prose-content mt-3" /> : null}
          </section>
        ))}
        {manageCookies ? (
          <div className="mt-8">
            <ConsentBanner mode="manage" />
          </div>
        ) : null}
        <section>
          <h2 className="mt-10 text-[1.35rem] font-bold text-graphite-900">Contact</h2>
          <address className="mt-3 not-italic leading-relaxed text-ink-700">
            {office ? (
              <>
                <strong className="block text-graphite-900">{office.name}</strong>
                <span className="whitespace-pre-line">{office.address}</span>
                {office.phone ? <span className="mt-1 block">{office.phone}</span> : null}
              </>
            ) : null}
            <span className="mt-1 block">
              <a href={`mailto:${UAE_CONTACT.email}`} className="text-accent-700 underline underline-offset-2">{UAE_CONTACT.email}</a>
            </span>
          </address>
        </section>
        <nav aria-label="Our policies" className="mt-10 border-t border-line pt-6">
          <h2 className="text-[1.1rem] font-bold text-graphite-900">Our policies</h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {OTHER_POLICIES.filter((link) => link.href !== doc.path).map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-accent-700 underline underline-offset-2">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
