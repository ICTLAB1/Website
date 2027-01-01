import { publishedTeam } from "@/lib/queries/trust";
import { isUae } from "@/lib/region-server";

/**
 * The people behind the quotations: first name, role and the certifications they hold, with an optional photo.
 * Renders nothing until at least one team member is published in the admin panel. India site only.
 */
export async function TeamSection() {
  if (await isUae()) return null;
  const team = await publishedTeam();
  if (team.length === 0) return null;

  return (
    <section aria-labelledby="team" className="container-page py-10">
      <h2 id="team" className="text-[1.5rem] font-bold text-graphite-900">
        The team you will speak to
      </h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {team.map((person) => (
          <li
            key={person.id}
            className="flex gap-4 rounded-(--radius-lg) border border-line bg-white p-5"
          >
            {person.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- a small admin-supplied portrait
              <img
                src={person.photoUrl}
                alt=""
                width={64}
                height={64}
                loading="lazy"
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-shop-blue-700 text-[1.4rem] font-bold text-white"
              >
                {person.firstName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[17px] font-semibold text-graphite-900">
                {person.firstName}
              </p>
              <p className="text-meta text-ink-600">{person.role}</p>
              {person.certifications.length > 0 ? (
                <ul className="mt-2 space-y-0.5 text-[13.5px] text-ink-600">
                  {person.certifications.map((cert) => (
                    <li key={cert} className="flex gap-1.5">
                      <span aria-hidden="true" className="text-accent-700">
                        ✓
                      </span>
                      {cert}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
