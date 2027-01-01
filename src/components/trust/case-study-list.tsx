import type { publishedCaseStudies } from "@/lib/queries/trust";

type Study = Awaited<ReturnType<typeof publishedCaseStudies>>[number];

/** The case studies, each as problem / what we supplied / result. */
export function CaseStudyList({ studies }: { studies: Study[] }) {
  return (
    <div className="space-y-6">
      {studies.map((study) => (
        <article
          key={study.id}
          id={study.slug}
          className="rounded-(--radius-lg) border border-line bg-white p-6"
        >
          <p className="text-label font-semibold uppercase tracking-[0.14em] text-accent-700">
            {study.industry}
          </p>
          <h2 className="mt-1 text-[1.3rem] font-bold text-graphite-900">
            {study.title}
          </h2>
          <dl className="mt-4 grid gap-4 md:grid-cols-3">
            {(
              [
                ["The problem", study.problem],
                ["What we supplied", study.supplied],
                ["The result", study.result],
              ] as const
            ).map(([label, text]) => (
              <div key={label}>
                <dt className="text-meta font-semibold text-graphite-900">
                  {label}
                </dt>
                <dd className="mt-1 whitespace-pre-line text-[16px] leading-relaxed text-ink-700">
                  {text}
                </dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  );
}
