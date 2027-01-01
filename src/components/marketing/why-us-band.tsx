import { isUae } from "@/lib/region-server";
import { currentCertifications } from "@/lib/queries/certifications";
import { getSiteConfig } from "@/lib/site-config";

/**
 * "Why organisations work with us" and "Talk to our team", side by side, under
 * the company and solution pages.
 *
 * A checklist on a blue panel, and a quiet box with the sales number. Every line
 * is a statement already made elsewhere on the site, or read from the settings
 * and certification records, so the panel cannot say something the rest of the
 * site does not: the standards come from `currentCertifications`, the second
 * office only when one is configured, and the phone and email from the site
 * settings.
 */
export async function WhyUsBand() {
  const [config, certifications] = await Promise.all([getSiteConfig(), currentCertifications()]);
  const uae = await isUae();
  const points = [
    "Microsoft, Adobe and Autodesk licensing on one quotation and one purchase order",
    ...(uae ? ["Quotations for UAE and GCC businesses"] : ["GST invoice with every order"]),
    ...(!uae && config.foundedYear ? [`In business since ${config.foundedYear}`] : []),
    "Partner pricing for teams, with help on setup and renewals",
    ...(certifications.length > 0 ? [`Certified: ${certifications.map((c) => c.standard).join(", ")}`] : []),
    ...(config.secondaryEntity ? ["Offices in India and the UAE"] : []),
  ];
  const tel = config.phone.sales?.replace(/[^+\d]/g, "");

  return (
    <section aria-labelledby="why-us" className="container-page py-10">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-(--radius-lg) bg-shop-blue-700 p-6 text-white sm:p-8">
          <h2 id="why-us" className="text-[1.4rem] font-bold text-white">
            Why organisations work with us
          </h2>
          <ul className="mt-5 space-y-3 text-[16.5px]">
            {points.map((point) => (
              <li key={point} className="flex gap-3 border-b border-white/15 pb-3 last:border-b-0 last:pb-0">
                <span aria-hidden="true" className="text-shop-amber-500">✓</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col justify-center rounded-(--radius-lg) border border-line bg-surface-muted p-6 text-center sm:p-8">
          <p className="text-[1.25rem] font-semibold text-graphite-900">Looking for advice?</p>
          <p className="mt-1 text-[16px] text-ink-600">Talk to our team about your requirement.</p>
          {config.phone.sales && tel ? (
            <a href={`tel:${tel}`} className="mt-4 text-[1.15rem] font-semibold text-shop-blue-700 hover:underline">
              {config.phone.sales}
            </a>
          ) : null}
          {config.email.sales ? (
            <a href={`mailto:${config.email.sales}`} className="mt-1 text-[16px] text-shop-blue-700 hover:underline">
              {config.email.sales}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
