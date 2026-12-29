import { uaeLinkable } from "@/lib/region";
import { uaeText } from "@/lib/uae-wording";
import { regionForRender } from "@/lib/region-server";
import Link from "next/link";

import { FaqAccordion } from "@/components/ui/faq-accordion";
import { Markdown } from "@/components/markdown";
import { answerFor } from "@/lib/content/answers";
import { prisma } from "@/lib/db";
import { JsonLd, absoluteUrl } from "@/lib/seo";
import { currentPartnerBadges } from "@/components/layout/accreditation-strip";
import { resolvePriceTokens } from "@/lib/price-tokens";

/**
 * A plain answer at the top of a page, then short question headings with direct answers.
 *
 * The shape a search engine or an AI assistant quotes from: what the thing is, what it
 * costs in India, who it is for, and who is selling it. The reseller wording is never
 * written here — it is the brand's current published partner designation where the site
 * holds one, and "<Brand> reseller" where it does not.
 */
const NAMES = { adobe: "Adobe", autodesk: "Autodesk", microsoft: "Microsoft", zoho: "Zoho" } as const;

export async function AnswerBlock({ path, inline = false }: { path: string; inline?: boolean }) {
  const entry = answerFor(path);
  if (!entry) return null;

  let reseller = "a reseller";
  if (entry.brand !== "multi") {
    const name = NAMES[entry.brand];
    const badge = (await currentPartnerBadges()).find((candidate) => candidate.slug === entry.brand);
    const phrase = badge ? `${badge.name} ${badge.label}` : `${name} reseller`;
    reseller = `${/^[aeiou]/i.test(phrase) ? "an" : "a"} ${phrase}`;
  }

  // On the UAE site the sentences about GST and India are left out or reworded, as on the rest of the page.
  const onUae = regionForRender() === "AE";
  const clean = (text: string) => (onUae ? uaeText(text, { closer: false }) : text);
  // The catalogue price sentence is for the Indian site: the UAE site quotes on request and states no rupee figure.
  const opening = entry.priceLine && !onUae ? `${entry.answer} ${entry.priceLine}` : entry.answer;
  const texts = [opening, ...entry.qas.map((qa) => qa.a)].map((text) => clean(text.replace("{reseller}", reseller)));
  const resolved = await resolvePriceTokens(texts);
  const guide = entry.guide
    ? await prisma.blogPost.findFirst({
        where: { slug: entry.guide.slug, status: "PUBLISHED", deletedAt: null },
        select: { slug: true },
      })
    : null;

  // A landing page about one product is a WebPage about it. The Product entry (price, image, availability) lives on the
  // product's own page, so a product is described once and not by two pages at once.
  let schema: Record<string, unknown> | null = null;
  if (entry.schemaProduct) {
    const product = await prisma.product.findUnique({ where: { slug: entry.schemaProduct }, select: { name: true } });
    if (product) {
      schema = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: product.name,
        description: resolved[0],
        url: absoluteUrl(path),
        about: { "@type": "Thing", name: product.name, url: absoluteUrl(`/products/${entry.schemaProduct}`) },
      };
    }
  }

  return (
    <>
    {schema ? <JsonLd data={schema} /> : null}
    <section aria-label="Quick answer" className={inline ? "mt-6 max-w-3xl rounded-(--radius-lg) border border-line bg-surface-muted p-5" : "border-b border-line bg-white py-8"}>
      <div className={inline ? "" : "container-page max-w-4xl"}>
        <p className="text-label font-semibold uppercase tracking-[0.12em] text-accent-700">Quick answer</p>
        <p className="mt-2 text-[18.5px] leading-relaxed text-graphite-900">{resolved[0]}</p>
        {entry.guide && guide && (regionForRender() !== "AE" || uaeLinkable(`/blog/${guide.slug}`)) ? (
          <p className="mt-2 text-[16.5px]">
            <Link href={`/blog/${guide.slug}`} className="font-medium text-accent-700 underline underline-offset-2">
              {entry.guide.label}
            </Link>
          </p>
        ) : null}
        {entry.qas.length > 0 ? (
          <div className="mt-6">
            <FaqAccordion
              items={entry.qas.map((qa, index) => ({
                question: clean(qa.q),
                answer: resolved[index + 1]!,
                content: <Markdown body={resolved[index + 1]!} className="prose-content text-[16px]" />,
              }))}
            />
          </div>
        ) : null}
      </div>
    </section>
    </>
  );
}
