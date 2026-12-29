import { BLOG_SEE_ALSO, RelatedGuides } from "@/components/marketing/related-guides";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { getFaqsByTopic, getPostBySlug, getRelatedPosts } from "@/lib/queries/content";
import { FaqList } from "@/components/ui/accordion";
import { resolvePriceTokens } from "@/lib/price-tokens";
import { absoluteUrl, buildMetadata, JsonLd } from "@/lib/seo";
import { AUTHOR_NAME, AuthorBox } from "@/components/blog/author-box";
import { GetInTouchCard } from "@/components/enquiry/get-in-touch-card";
import { getSiteConfig } from "@/lib/site-config";
import { Markdown } from "@/components/markdown";
import { AnswerBlock } from "@/components/marketing/answer-block";
import { CompareWith, WhyBuyTechZoid } from "@/components/marketing/page-upgrades";
import { RelatedPages } from "@/components/marketing/related-pages";
import { isM365Guide, M365PlansLink } from "@/components/marketing/m365-plans-link";
import { BLOG_META_TITLES, blogSnippet } from "@/lib/content/blog-snippets";
import { withBuyerFaqs } from "@/lib/content/buyer-faqs";
import { formatDate } from "@/lib/utils";
import { regionalMetadata } from "@/lib/regional-metadata";
import { regionForRender } from "@/lib/region-server";
import { uaeText } from "@/lib/uae-wording";

type PageProps = { params: Promise<{ slug: string }> };

/**
 * Rendered on request, never prerendered.
 *
 * The root layout renders the header, which reads the session cookie to decide
 * whether to show "Sign in" or the account menu — so no page in this
 * application can be static HTML, and this route used to claim otherwise. It
 * declared `generateStaticParams`, which marked it SSG, and Next then tried to
 * statically generate it on demand and failed on the cookie read.
 *
 * Nothing is lost by dropping it. Every database read behind this page goes
 * through the tag-based cache, so the work per request is a cache lookup, and
 * an edit in the admin panel invalidates it immediately — which is better than
 * a prerender that only refreshes on redeploy.
 */

async function generateMetadataIndia({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    return buildMetadata({
      title: "Article not found",
      description: "This article is no longer available.",
      path: `/blog/${slug}`,
      noIndex: true,
    });
  }

  // Articles about a priced product get the product, its catalogue price, a trust line and an action.
  const snippet = await blogSnippet(post.slug);
  return buildMetadata({
    title: BLOG_META_TITLES[post.slug] ?? snippet?.title ?? post.title,
    description: snippet?.description ?? post.excerpt,
    finalDescription: Boolean(snippet),
    path: `/blog/${post.slug}`,
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    keywords: post.tags,
  });
}

export async function generateMetadata(...args: Parameters<typeof generateMetadataIndia>): Promise<Metadata> {
  return regionalMetadata(await generateMetadataIndia(...args));
}

/**
 * Guides whose search is better answered by a product page, which is the main page for it. The guide keeps
 * its own address and its own ranking; it opens with a link to the page that has the price.
 */
const MAIN_PAGE_NOTE: Record<string, { href: string; label: string }> = {
  "windows-11-pro-upgrade-licence-price-in-india": {
    href: "/products/windows-11-pro-upgrade",
    label: "Windows 11 Pro Licence Price in India",
  },
};

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  // On techzoid.ae the summary is rewritten for UAE buyers (VAT, dirhams); the India site shows it as written.
  const excerpt = regionForRender() === "AE" ? uaeText(post.excerpt, { closer: false }) : post.excerpt;
  const related = await getRelatedPosts(post.slug, post.category, 3);
  // Questions written for this article, stored under the topic `blog:<slug>`.
  const rawFaqs = await getFaqsByTopic(`blog:${post.slug}`);
  // Prices in the article and its answers are tokens, resolved from the catalogue now.
  // The six buyer questions on the articles that carry them, after the article's own.
  const allFaqs = withBuyerFaqs(`/blog/${post.slug}`, rawFaqs);
  const [body, ...answers] = await resolvePriceTokens([post.body, ...allFaqs.map((faq) => faq.answer)]);
  const faqs = allFaqs.map((faq, index) => ({ ...faq, answer: answers[index]! }));
  const config = await getSiteConfig();

  return (
    <div className="container-page pb-16">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.category, href: `/blog?category=${encodeURIComponent(post.category)}` },
          { label: post.title },
        ]}
      />

      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
      <article className="min-w-0 max-w-3xl">
        <header className="mb-10 border-b border-line pb-8">
          <p className="text-[13.5px] font-semibold uppercase tracking-[0.12em] text-accent-700">
            {post.category}
          </p>
          <h1 className="mt-3 text-3xl leading-tight sm:text-[2.4rem]">{post.title}</h1>
          {excerpt ? <p className="mt-4 text-[18.5px] leading-relaxed text-ink-600">{excerpt}</p> : null}
          <p className="mt-5 text-[15px] text-ink-500">
            <time dateTime={post.publishedAt?.toISOString()}>{formatDate(post.publishedAt)}</time>
            {" · "}
            Last reviewed: <time dateTime={post.updatedAt.toISOString()}>{formatDate(post.updatedAt)}</time>
            {" · "}
            {post.readMinutes} min read
            {` · By ${AUTHOR_NAME}`}
          </p>
        </header>

        {MAIN_PAGE_NOTE[post.slug] ? (
          <p className="mb-6 rounded-(--radius-md) border border-line bg-surface-muted px-4 py-3 text-[16.5px] text-ink-700">
            The current price and how to order are on{" "}
            <Link href={MAIN_PAGE_NOTE[post.slug]!.href} className="font-medium text-accent-700 underline underline-offset-2">
              {MAIN_PAGE_NOTE[post.slug]!.label}
            </Link>
            . This guide explains what the licence is and how to choose.
          </p>
        ) : null}

        <AnswerBlock path={`/blog/${post.slug}`} inline />

        <Markdown body={body!} />

        <CompareWith path={`/blog/${post.slug}`} className="mt-10" />
        <RelatedPages path={`/blog/${post.slug}`} className="mt-10" />
        <WhyBuyTechZoid path={`/blog/${post.slug}`} className="mt-10" />

        {faqs.length > 0 ? (
          <section aria-labelledby="blog-faq" className="mt-12 border-t border-line pt-8">
            <h2 id="blog-faq" className="text-[1.5rem]">
              Frequently asked questions
            </h2>
            <div className="mt-5">
              <FaqList items={faqs} url={absoluteUrl(`/blog/${post.slug}`)} />
            </div>
          </section>
        ) : null}

        {isM365Guide(post.slug) ? <M365PlansLink className="mt-10 border-t border-line pt-6" /> : null}

        {BLOG_SEE_ALSO[post.slug] ? <RelatedGuides inline slugs={BLOG_SEE_ALSO[post.slug]} heading="Read next" /> : null}

        {post.tags.length > 0 ? (
          <ul className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/search?q=${encodeURIComponent(tag)}`}
                  rel="nofollow"
                  className="inline-block rounded-(--radius-sm) bg-surface-sunken px-2.5 py-1 text-[13.5px] text-ink-600 hover:bg-graphite-100 hover:text-graphite-800"
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        <AuthorBox />

        <aside className="mt-10 rounded-(--radius-lg) bg-graphite-900 p-6 sm:p-8">
          <h2 className="text-[1.35rem] text-white">Need this applied to your organisation?</h2>
          <p className="mt-3 text-[16px] leading-relaxed text-graphite-200">
            We will review your actual licence position and renewal dates, and tell you what is
            recoverable and where you are exposed — before recommending anything new.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/enquiry">Request a review</ButtonLink>
            <ButtonLink href="/services/software-asset-management" variant="onDark">
              Software asset management
            </ButtonLink>
          </div>
        </aside>
      </article>

      {/* The side column, as an article site has it: more to read, and a short way to ask. */}
      <aside aria-label="Related articles and enquiry" className="mt-12 space-y-8 lg:mt-0 lg:sticky lg:top-40 lg:self-start">
        {related.length > 0 ? (
          <section aria-labelledby="blog-more">
            <h2 id="blog-more" className="text-[15px] font-bold uppercase tracking-[0.12em] text-ink-500">
              More articles
            </h2>
            <ol className="mt-3 divide-y divide-line">
              {related.map((entry, index) => (
                <li key={entry.slug} className="flex gap-4 py-4">
                  <span aria-hidden="true" className="text-[1.5rem] font-bold leading-none text-shop-blue-700/40">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-ink-500">{entry.category}</p>
                    <Link href={`/blog/${entry.slug}`} className="mt-1 block text-[16.5px] font-semibold leading-snug text-graphite-900 hover:text-shop-blue-700">
                      {entry.title}
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        <GetInTouchCard subject={`Blog: ${post.title}`.slice(0, 120)} source="blog_post" phone={config.phone.sales} email={config.email.sales} />
      </aside>
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: excerpt || undefined,
          articleSection: post.category,
          keywords: post.tags.join(", "),
          url: absoluteUrl(`/blog/${post.slug}`),
          datePublished: post.publishedAt?.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          // The team credited in the byline box, as part of the business that publishes it.
          author: {
            "@type": "Organization",
            name: AUTHOR_NAME,
            url: absoluteUrl("/about"),
            parentOrganization: { "@id": `${config.url}/#localbusiness` },
          },
          publisher: {
            "@type": "Organization",
            name: config.entityName,
            url: config.url,
          },
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": absoluteUrl(`/blog/${post.slug}`),
          },
        }}
      />
    </div>
  );
}
