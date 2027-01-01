import Image from "next/image";

import { GoogleReviewsSection } from "@/components/trust/google-reviews-section";
import { Testimonials } from "@/components/reviews/testimonials";
import { safeClientLogo } from "@/lib/client-logo";
import { publishedClientLogos } from "@/lib/queries/client-logos";
import { publishedTestimonials } from "@/lib/queries/reviews";
import { isUae } from "@/lib/region-server";

/**
 * Customer proof on the home page: customers' logos (only those with permission), testimonials (only those with a
 * recorded consent) and our Google reviews. Each part renders nothing until its data exists, so with nothing entered
 * this whole block is empty. India site only.
 */
export async function HomeProof() {
  if (await isUae()) return null;
  const [logos, testimonials] = await Promise.all([
    publishedClientLogos(),
    publishedTestimonials(),
  ]);
  const shown = logos.flatMap((logo) => {
    const src = safeClientLogo(logo.logoUrl);
    return src ? [{ name: logo.name, src }] : [];
  });
  const general = testimonials
    .filter((item) => !item.brand && !item.service)
    .slice(0, 3);

  return (
    <>
      {shown.length > 0 ? (
        <section
          aria-labelledby="home-clients"
          className="container-page py-10"
        >
          <h2
            id="home-clients"
            className="text-[1.5rem] font-bold text-graphite-900"
          >
            Organisations that buy from us
          </h2>
          <ul className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-6">
            {shown.map((logo) => (
              <li key={logo.name}>
                <Image
                  src={logo.src}
                  alt={logo.name}
                  width={140}
                  height={48}
                  className="h-12 w-auto max-w-[9rem] object-contain"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {general.length > 0 ? (
        <section className="container-page py-10">
          <Testimonials items={general} heading="What customers say" />
        </section>
      ) : null}
      <GoogleReviewsSection />
    </>
  );
}
