import Image from "next/image";
import Link from "next/link";

type IconProps = { className?: string; "aria-hidden"?: boolean };

/** Small line icons, drawn here because the site has no icon library. */
function Svg({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}
const ArrowRight = (p: IconProps) => <Svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
const ShieldCheck = (p: IconProps) => <Svg {...p}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></Svg>;
const Headset = (p: IconProps) => <Svg {...p}><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /><path d="M19 20c0 1-2 2-5 2" /></Svg>;
const Layers = (p: IconProps) => <Svg {...p}><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /></Svg>;
const Users = (p: IconProps) => <Svg {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" /><circle cx="17" cy="9" r="2.4" /><path d="M16 14.2c2.9.2 5 2.3 5 5.3" /></Svg>;
const BadgeCheck = (p: IconProps) => <Svg {...p}><path d="M12 3l2.4 1.7 3-.1.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.1L12 21l-2.4-1.7-3 .1-.9-2.9L3.3 14.7l1-2.8-1-2.8 2.4-1.8.9-2.9 3 .1L12 3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></Svg>;
const MapPin = (p: IconProps) => <Svg {...p}><path d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.4 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></Svg>;

/**
 * The techzoid.ae home page: a dark hero, the partner strip, the four solution areas and a band of facts.
 *
 * The statements on it were confirmed by the business for this page: the customer, brand and
 * satisfaction figures, and the partner names shown in the strip. The partner badges and the logo are
 * the ones already used on the site.
 */
const PARTNERS: Array<{ name: string; logo: string; note?: string; w: number; h: number }> = [
  { name: "Microsoft", logo: "/brands/microsoft.png", note: "Solutions Partner", w: 120, h: 28 },
  { name: "Adobe", logo: "/brands/adobe.png", note: "Certified Reseller", w: 96, h: 28 },
  { name: "Autodesk", logo: "/brands/autodesk.svg", note: "Authorized Partner", w: 120, h: 28 },
  { name: "Google Workspace", logo: "/brands/google-workspace.png", note: "Partner", w: 130, h: 28 },
  { name: "Zoho", logo: "/brands/zoho.svg", w: 80, h: 28 },
  { name: "HP", logo: "/brands/hp.png", w: 48, h: 40 },
  { name: "Lenovo", logo: "/brands/lenovo.png", w: 100, h: 28 },
  { name: "Dell", logo: "/brands/dell.svg", w: 56, h: 40 },
  { name: "Cisco", logo: "/brands/cisco.svg", w: 80, h: 32 },
];

const SOLUTIONS = [
  { title: "Microsoft Solutions", text: "Microsoft 365, Office, Windows Server, Azure and more.", href: "/brands/microsoft", logo: "/brands/microsoft.png" },
  { title: "Adobe Solutions", text: "Creative Cloud, Acrobat, Document Cloud and business licensing.", href: "/brands/adobe", logo: "/brands/adobe.png" },
  { title: "Autodesk Solutions", text: "AutoCAD, Revit, AEC Collection and industry solutions.", href: "/brands/autodesk", logo: "/brands/autodesk.svg" },
  { title: "Cloud & IT Services", text: "Migration, infrastructure, security and managed IT support.", href: "/services", logo: null },
];

const FACTS = [
  { icon: Users, value: "500+", label: "Business Customers" },
  { icon: BadgeCheck, value: "20+", label: "Technology Brands" },
  { icon: MapPin, value: "UAE", label: "Local Presence & Support" },
  { icon: Headset, value: "99%", label: "Customer Satisfaction" },
];

export function UaeHome() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#0a1a33] text-white">
        <Image
          src="/images/uae/uae-hero.webp"
          alt="The Dubai skyline at dusk beside the TechZoid Technologies F.Z.E. building"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-[70%_center]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0a1a33] via-[#0a1a33]/85 to-[#0a1a33]/10" />
        <div className="container-page pb-28 pt-14 sm:pt-20 lg:pb-32">
          <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-white/90">
            <span aria-hidden className="h-4 w-[3px] bg-[#f97316]" />
            UAE&rsquo;s trusted technology partner
          </p>
          <h1 className="mt-5 max-w-xl text-[2.4rem] font-extrabold leading-[1.08] !text-white sm:text-[3.2rem]">
            Enterprise Software &amp; IT Solutions for <span className="text-[#fb923c]">Modern Business</span>
          </h1>
          <p className="mt-5 max-w-lg text-[17.5px] leading-relaxed text-white/90">
            Microsoft, Adobe, Autodesk and end-to-end IT solutions to help organisations in the UAE work smarter, stay secure and grow faster.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/enquiry?market=ae"
              rel="nofollow"
              className="inline-flex items-center gap-2 rounded-md bg-[#c2410c] px-6 py-3 text-[16px] font-semibold text-white hover:bg-[#9a3412]"
            >
              Get a Quote <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/products"
              className="inline-flex items-center rounded-md border border-white/70 px-6 py-3 text-[16px] font-semibold text-white hover:bg-white/10"
            >
              Explore Solutions
            </Link>
          </div>
          <ul className="mt-9 grid max-w-xl gap-4 text-[14.5px] text-white/90 sm:grid-cols-3">
            <li className="flex items-center gap-3"><ShieldCheck className="h-8 w-8 shrink-0 text-[#fb923c]" aria-hidden />Genuine Licences &amp; Subscriptions</li>
            <li className="flex items-center gap-3"><Headset className="h-8 w-8 shrink-0 text-[#fb923c]" aria-hidden />Expert Consultation &amp; Deployment</li>
            <li className="flex items-center gap-3"><Layers className="h-8 w-8 shrink-0 text-[#fb923c]" aria-hidden />Reliable Support Across UAE</li>
          </ul>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-14">
        <ul className="flex flex-wrap items-center justify-center gap-x-9 gap-y-5 rounded-xl border border-line bg-white px-6 py-5 shadow-lg" aria-label="Brands and partners">
          {PARTNERS.map((partner) => (
            <li key={partner.name} className="flex flex-col items-center gap-1">
              <Image src={partner.logo} alt={partner.name} width={partner.w} height={partner.h} className="h-8 w-auto object-contain" />
              {partner.note ? <span className="text-[12px] text-ink-600">{partner.note}</span> : null}
            </li>
          ))}
        </ul>
      </div>

      <section className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-start">
          <div>
            <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-graphite-900">
              <span aria-hidden className="h-4 w-[3px] bg-[#c2410c]" />
              Our solutions
            </p>
            <h2 className="mt-4 text-[2rem] font-extrabold leading-tight text-graphite-900">Complete Technology Solutions for Your Business</h2>
            <p className="mt-4 text-[16.5px] leading-relaxed text-ink-600">
              From software licensing to cloud, infrastructure and managed IT services, we provide everything your business needs in the UAE.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {SOLUTIONS.map((solution) => (
              <li key={solution.title}>
                <Link
                  href={solution.href}
                  className="group flex h-full flex-col rounded-xl border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    {solution.logo ? <Image src={solution.logo} alt="" width={32} height={32} className="h-8 w-8 object-contain" /> : <Layers className="h-8 w-8 text-sky-700" aria-hidden />}
                    <h3 className="text-[17px] font-bold leading-tight text-graphite-900">{solution.title}</h3>
                  </div>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-ink-600">{solution.text}</p>
                  <span className="mt-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c2410c] text-[#c2410c] group-hover:bg-[#c2410c] group-hover:text-white">
                    <ArrowRight className="h-4 w-4" aria-hidden />
                    <span className="sr-only">Explore {solution.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-[#0a1a33] text-white" aria-label="TechZoid in numbers">
        <ul className="container-page grid grid-cols-2 gap-y-6 py-8 lg:grid-cols-4">
          {FACTS.map(({ icon: Icon, value, label }) => (
            <li key={label} className="flex items-center gap-4 lg:border-l lg:border-white/15 lg:pl-8 lg:first:border-l-0 lg:first:pl-0">
              <Icon className="h-10 w-10 shrink-0 text-[#fb923c]" aria-hidden />
              <div>
                <p className="text-[1.9rem] font-extrabold leading-none text-white">{value}</p>
                <p className="mt-1 text-[14.5px] text-white/85">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
