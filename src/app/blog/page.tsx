import { regionForRender } from "@/lib/region-server";
import { uaeText } from "@/lib/uae-wording";
import { cleanQuery } from "@/lib/catalogue-params";
import { PhotoHeader } from "@/components/marketing/page-photo";
import { photoForPath } from "@/lib/page-photos";
import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/states";
import { getPostCategories, getPublishedPosts } from "@/lib/queries/content";
import { buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { regionalMetadata } from "@/lib/regional-metadata";

const indiaMetadata: Metadata = buildMetadata({
  title: "Licensing & Procurement Blog",
  description:
    "Practical guidance on Microsoft, Adobe and Autodesk licensing, IT procurement, cloud cost, cybersecurity and software asset management.",
  path: "/blog",
});

export async function generateMetadata(): Promise<Metadata> {
  return regionalMetadata(indiaMetadata);
}

type PageProps = { searchParams: Promise<{ category?: string | string[] }> };

export default async function BlogIndexPage({ searchParams }: PageProps) {
  const raw = await searchParams;
  // `?category=%00` or a repeated `?category=a&category=b` used to reach the database as given and answered 500.
  const params = { category: cleanQuery(raw.category) };
  const [categories, posts] = await Promise.all([
    getPostCategories(),
    getPublishedPosts({ category: params.category }),
  ]);

  const photo = photoForPath("/blog");

  // The magazine opening needs enough articles to fill it, and is for the unfiltered view only.
  const magazine = !params.category && posts.length >= 5;
  const lead = posts[0]!;
  const recent = magazine ? posts.slice(1, 4) : [];
  const rest = magazine ? posts.slice(4) : posts;

  return (
    <>
      <div className="container-page">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Blog" }]} />
      </div>
      {photo ? (
        <PhotoHeader photo={photo}>
          <h1 className="text-3xl text-white sm:text-4xl">
            Licensing and procurement
          </h1>
          <p className="mt-4 text-[17.5px] leading-relaxed text-graphite-100">
            Practical explainers on the decisions that cost the most when they
            go wrong — written for people making the purchase rather than for a
            search engine.
          </p>
        </PhotoHeader>
      ) : null}
      <div className="container-page pb-16 pt-10">
        <div className="mb-8 scroll-x">
          <div className="flex min-w-max gap-1.5 pb-1">
            <Link
              href="/blog"
              className={cn(
                "rounded-(--radius-md) px-3 py-2 text-[15px]",
                !params.category
                  ? "bg-shop-blue-700 font-medium text-white"
                  : "text-ink-600 hover:bg-surface-muted",
              )}
            >
              All
            </Link>
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/blog?category=${encodeURIComponent(category.name)}`}
                className={cn(
                  "whitespace-nowrap rounded-(--radius-md) px-3 py-2 text-[15px]",
                  params.category === category.name
                    ? "bg-shop-blue-700 font-medium text-white"
                    : "text-ink-600 hover:bg-surface-muted",
                )}
              >
                {category.name}
                <span className="ml-1.5 text-ink-500">{category.count}</span>
              </Link>
            ))}
          </div>
        </div>

        {posts.length === 0 ? (
          <EmptyState
            title="No articles in this category"
            description="Try another category, or view all articles."
          />
        ) : (
          <>
          {/* Magazine opening: the newest article large, the next three beside it. Only on the unfiltered first view. */}
          {magazine ? (
            <div className="mb-10 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <article className="flex flex-col justify-end rounded-(--radius-lg) bg-gradient-to-br from-shop-blue-700 to-career-navy-dark p-7 text-white sm:p-9 lg:min-h-[20rem]">
                <p className="text-[13.5px] font-semibold uppercase tracking-[0.12em] text-white/80">
                  {lead.category} &middot; Latest
                </p>
                <h2 className="mt-3 text-[1.6rem] font-bold leading-tight text-white sm:text-[2rem]">
                  <Link href={`/blog/${lead.slug}`} className="hover:underline">
                    {lead.title}
                  </Link>
                </h2>
                <p className="clamp-3 mt-3 max-w-2xl text-[16.5px] leading-relaxed text-white/90">{regionForRender() === "AE" ? uaeText(lead.excerpt) : lead.excerpt}</p>
                <p className="mt-5 text-[15px] text-white/80">
                  {formatDate(lead.publishedAt)} &middot; {lead.readMinutes} min read
                </p>
              </article>
              <aside aria-label="Most recent articles">
                <h2 className="text-[15px] font-bold uppercase tracking-[0.12em] text-ink-500">Most recent</h2>
                <ol className="mt-3 divide-y divide-line">
                  {recent.map((post, index) => (
                    <li key={post.slug} className="flex gap-4 py-4">
                      <span aria-hidden="true" className="text-[1.5rem] font-bold leading-none text-shop-blue-700/40">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-ink-500">
                          {post.category} &middot; {formatDate(post.publishedAt)}
                        </p>
                        <h3 className="mt-1 text-[16.5px] font-semibold leading-snug text-graphite-900">
                          <Link href={`/blog/${post.slug}`} className="hover:text-shop-blue-700">
                            {post.title}
                          </Link>
                        </h3>
                      </div>
                    </li>
                  ))}
                </ol>
              </aside>
            </div>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((post) => (
              <article
                key={post.slug}
                className="flex flex-col rounded-(--radius-lg) border border-line bg-white p-5 transition-colors hover:border-graphite-300"
              >
                <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-accent-700">
                  {post.category}
                </p>
                <h2 className="mt-2 text-[17.5px] font-semibold leading-snug text-graphite-900">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="hover:text-accent-700"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="clamp-3 mt-2 flex-1 text-[15px] leading-relaxed text-ink-600">
                  {regionForRender() === "AE" ? uaeText(post.excerpt) : post.excerpt}
                </p>
                <p className="mt-4 text-[13.5px] text-ink-500">
                  {formatDate(post.publishedAt)} &middot; {post.readMinutes} min
                  read
                </p>
              </article>
            ))}
          </div>
          </>
        )}
      </div>
    </>
  );
}
