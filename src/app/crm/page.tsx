import type { Metadata } from "next";
import Image from "next/image";
import { Poppins } from "next/font/google";
import Link from "next/link";

import { ZoidflowPricing } from "@/components/marketing/zoidflow-pricing";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import {
  ZOIDFLOW_APP_URL,
  ZOIDFLOW_COLUMNS,
  ZOIDFLOW_DESCRIPTION,
  ZOIDFLOW_FAQS,
  ZOIDFLOW_FEATURES,
  ZOIDFLOW_PLANS,
  ZOIDFLOW_TITLE,
  ZOIDFLOW_TRIAL_URL,
  ZOIDFLOW_WHY,
} from "@/lib/content/zoidflow";
import { absoluteUrl, buildMetadata, JsonLd, organizationSchema } from "@/lib/seo";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap", variable: "--font-poppins" });

const PATH = "/crm";
const OG_IMAGE = "/images/crm/zoidflow-og.jpg";

export function generateMetadata(): Metadata {
  const base = buildMetadata({ title: ZOIDFLOW_TITLE, absoluteTitle: true, description: ZOIDFLOW_DESCRIPTION, finalDescription: true, path: PATH });
  const image = [{ url: absoluteUrl(OG_IMAGE), width: 1200, height: 630, alt: "ZoidFlow CRM dashboard shown on a manager's desktop" }];
  return {
    ...base,
    openGraph: { ...base.openGraph, images: image },
    twitter: { ...base.twitter, card: "summary_large_image", images: [absoluteUrl(OG_IMAGE)] },
  };
}

const NAVY = "bg-[#072B4E]";
const BTN_PRIMARY = "inline-flex items-center justify-center rounded-xl bg-[#F58220] px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-[#F58220]/25 transition-colors hover:bg-[#e07412]";
const BTN_GHOST = "inline-flex items-center justify-center rounded-xl border border-white/40 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-white/10";

/** The ZF monogram: navy rounded square, white Z, orange F. */
function Monogram({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="ZoidFlow logo">
      <rect width="48" height="48" rx="11" fill="#072B4E" stroke="#fff" strokeOpacity=".25" />
      <path d="M11 14h17l-11 15h12" fill="none" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 17H27l-3 14M27 24h9" fill="none" stroke="#F58220" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---- Screenshot stand-ins: labelled mock-ups in the brand colours, built in markup ---- */

function Frame({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl bg-white text-[#072B4E] shadow-[0_20px_50px_-20px_rgba(7,43,78,0.45)] ring-1 ring-[#072B4E]/10 ${className}`}>
      <div className="flex items-center gap-1.5 border-b border-[#072B4E]/10 bg-[#F7F8FB] px-3 py-2">
        <span className="size-2 rounded-full bg-[#F58220]" />
        <span className="size-2 rounded-full bg-[#072B4E]/25" />
        <span className="size-2 rounded-full bg-[#072B4E]/25" />
        <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-[#072B4E]/60">{title}</span>
      </div>
      <div className="p-3 text-[11px]">{children}</div>
    </div>
  );
}

const KPIS: Array<[string, string]> = [["Leads", "248"], ["Deals", "96"], ["Revenue", "₹18.4 L"], ["Outstanding", "₹3.2 L"]];
const STAGES: Array<[string, number]> = [["New lead", 64], ["Qualified", 42], ["Proposal", 38], ["Negotiation", 16], ["Won", 9]];
const BARS = [28, 38, 33, 52, 61, 74];

function DashboardMock() {
  return (
    <Frame title="Dashboard">
      <div className="grid grid-cols-4 gap-2">
        {KPIS.map(([k, v]) => (
          <div key={k} className="rounded-lg bg-[#F7F8FB] p-2">
            <div className="text-[9px] text-[#072B4E]/60">{k}</div>
            <div className="text-sm font-extrabold">{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-[#F7F8FB] p-2">
          <div className="mb-1 font-semibold">Sales pipeline</div>
          {STAGES.map(([s, n]) => (
            <div key={s} className="mb-1 flex items-center gap-1.5">
              <div className="h-3 rounded bg-[#072B4E]" style={{ width: `${n + 20}%`, opacity: 0.4 + n / 120 }} />
              <span className="text-[9px]">{s}</span>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-[#F7F8FB] p-2">
          <div className="mb-1 font-semibold">Sales trend</div>
          <div className="flex h-16 items-end gap-1.5">
            {BARS.map((h, i) => (
              <div key={i} className="flex-1 rounded-t bg-[#F58220]" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
}

function ListMock({ title, rows }: { title: string; rows: Array<[string, string, string]> }) {
  return (
    <Frame title={title}>
      {rows.map(([a, b, c]) => (
        <div key={a} className="flex items-center justify-between border-b border-[#072B4E]/10 py-1.5 last:border-0">
          <span className="font-semibold">{a}</span>
          <span className="text-[#072B4E]/60">{b}</span>
          <span className="rounded-full bg-[#F58220]/15 px-2 py-0.5 text-[9px] font-semibold text-[#b85a0a]">{c}</span>
        </div>
      ))}
    </Frame>
  );
}

function QuoteMock() {
  return (
    <Frame title="Quotation PDF">
      <div className="flex items-center justify-between">
        <Monogram size={26} />
        <span className="font-extrabold">QUOTATION</span>
      </div>
      <div className="mt-2 space-y-1">
        {["Item 1 · HSN code", "Item 2 · SAC code", "Item 3 · HSN code"].map((l) => (
          <div key={l} className="flex justify-between rounded bg-[#F7F8FB] px-2 py-1"><span>{l}</span><span>—</span></div>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-bold"><span>GST</span><span>shown on the PDF</span></div>
    </Frame>
  );
}

function KanbanMock() {
  return (
    <Frame title="Sales pipeline">
      <div className="grid grid-cols-3 gap-2">
        {["New", "Proposal", "Won"].map((c) => (
          <div key={c} className="rounded-lg bg-[#F7F8FB] p-1.5">
            <div className="mb-1 font-semibold">{c}</div>
            {[1, 2].map((n) => (
              <div key={n} className="mb-1 rounded border-l-2 border-[#F58220] bg-white p-1.5 shadow-sm">Deal card</div>
            ))}
          </div>
        ))}
      </div>
    </Frame>
  );
}

function ReportsMock() {
  return (
    <Frame title="Reports">
      <div className="flex h-24 items-end gap-2">
        {[40, 62, 48, 80, 70, 92].map((h, i) => (
          <div key={i} className="flex-1 rounded-t bg-[#072B4E]" style={{ height: `${h}%`, opacity: 0.45 + i / 12 }} />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[9px] text-[#072B4E]/60"><span>Sales</span><span>Collections</span><span>Team</span></div>
    </Frame>
  );
}

function InboxMock() {
  return (
    <Frame title="WhatsApp and mail inbox">
      <div className="space-y-1.5">
        <div className="w-4/5 rounded-xl rounded-tl-sm bg-[#F7F8FB] p-2">Please send the revised quotation.</div>
        <div className="ml-auto w-4/5 rounded-xl rounded-tr-sm bg-[#F58220]/15 p-2">Sent as a PDF on WhatsApp.</div>
        <div className="w-3/5 rounded-xl rounded-tl-sm bg-[#F7F8FB] p-2">Thank you.</div>
      </div>
    </Frame>
  );
}

function MobileMock() {
  return (
    <div className="mx-auto w-40 rounded-[1.75rem] border-[6px] border-[#072B4E] bg-white p-2.5 text-[#072B4E] shadow-[0_20px_50px_-20px_rgba(7,43,78,0.55)]">
      <div className="mx-auto mb-2 h-1 w-10 rounded bg-[#072B4E]/30" />
      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        {KPIS.map(([k, v]) => (
          <div key={k} className="rounded-lg bg-[#F7F8FB] p-1.5"><div className="text-[8px] opacity-60">{k}</div><b>{v}</b></div>
        ))}
      </div>
      <div className="mt-2 flex h-12 items-end gap-1">
        {BARS.map((h, i) => <div key={i} className="flex-1 rounded-t bg-[#F58220]" style={{ height: `${h}%` }} />)}
      </div>
    </div>
  );
}

const GALLERY: Array<{ caption: string; alt: string; mock: React.ReactNode }> = [
  { caption: "Dashboard: KPIs, pipeline and trend", alt: "ZoidFlow CRM dashboard showing sales pipeline and revenue", mock: <DashboardMock /> },
  { caption: "Customers list", alt: "ZoidFlow CRM customers list with status labels", mock: <ListMock title="Customers" rows={[["Customer A", "Delhi", "Active"], ["Customer B", "Mumbai", "Lead"], ["Customer C", "Pune", "Active"]]} /> },
  { caption: "Quotation and invoice PDF", alt: "ZoidFlow branded GST quotation PDF with HSN and SAC codes", mock: <QuoteMock /> },
  { caption: "Sales pipeline (Kanban)", alt: "ZoidFlow sales pipeline board with deal cards by stage", mock: <KanbanMock /> },
  { caption: "Reports", alt: "ZoidFlow reports chart for sales, collections and team performance", mock: <ReportsMock /> },
  { caption: "WhatsApp and mail inbox", alt: "ZoidFlow inbox showing a WhatsApp conversation about a quotation", mock: <InboxMock /> },
  { caption: "Mobile view", alt: "ZoidFlow CRM mobile view showing key numbers and sales trend", mock: <MobileMock /> },
];

const PICTURES = [
  { src: "/images/crm/zoidflow-sales-team-dashboard.webp", alt: "A sales executive using ZoidFlow CRM on a desktop in an Indian office", caption: "Sales and accounts teams" },
  { src: "/images/crm/zoidflow-owner-reports.webp", alt: "A business owner reviewing ZoidFlow CRM reports on a monitor", caption: "Owners and managers" },
  { src: "/images/crm/zoidflow-crm-on-laptop.webp", alt: "A team member working in ZoidFlow CRM on a laptop", caption: "Every team" },
];

export default async function CrmPage() {
  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "ZoidFlow",
    description: ZOIDFLOW_DESCRIPTION,
    url: absoluteUrl(PATH),
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    image: absoluteUrl(OG_IMAGE),
    publisher: { "@type": "Organization", name: "TechZoid Technologies Private Limited", url: absoluteUrl("/") },
    offers: [
      {
        "@type": "Offer",
        name: "14-day free trial",
        price: "0",
        priceCurrency: "INR",
        url: ZOIDFLOW_TRIAL_URL,
        description: "All features enabled, up to 3 users, no credit card.",
      },
      ...ZOIDFLOW_PLANS.map((plan) => ({
        "@type": "Offer",
        name: `ZoidFlow ${plan.name}`,
        priceCurrency: "INR",
        price: String(plan.yearly),
        url: ZOIDFLOW_TRIAL_URL,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: String(plan.yearly),
          priceCurrency: "INR",
          unitText: "per user per month, excluding GST",
          valueAddedTaxIncluded: false,
        },
      })),
    ],
  };
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: ZOIDFLOW_FAQS.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  const orgSchema = await organizationSchema();

  return (
    <div className={`${poppins.variable} font-[family-name:var(--font-poppins),system-ui,sans-serif] bg-[#F7F8FB] text-[#072B4E]`}>
      <JsonLd data={softwareSchema} />
      <JsonLd data={faqSchema} />
      <JsonLd data={orgSchema} />

      {/* Hero */}
      <section className={`${NAVY} relative isolate overflow-hidden text-white`}>
        <div aria-hidden="true" className="absolute -right-40 -top-40 -z-10 size-[34rem] rounded-full bg-[#F58220]/25 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-52 -left-32 -z-10 size-[30rem] rounded-full bg-[#2a5fa0]/40 blur-3xl" />
        <div className="container-page">
          <div className="[&_*]:!text-white/80">
            <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "ZoidFlow CRM" }]} />
          </div>
          <div className="grid items-center gap-10 pb-16 pt-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
            <div>
              <div className="flex items-center gap-3">
                <Monogram size={52} />
                <div>
                  <p className="text-2xl font-extrabold leading-none !text-white">ZoidFlow</p>
                  <p className="text-xs text-white/70">Where Business Flows Better. By TechZoid</p>
                </div>
              </div>
              <h1 className="mt-7 !text-white text-4xl font-extrabold leading-tight sm:text-5xl">
                ZoidFlow: <span className="text-[#F58220]">All-in-One Business CRM</span> for Indian Businesses
              </h1>
              <p className="mt-5 max-w-xl text-lg text-white/85">
                CRM software for India with sales automation, GST quotations and invoices, WhatsApp, orders, renewals, payments and reports, so your team runs on one platform.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={ZOIDFLOW_TRIAL_URL} className={BTN_PRIMARY}>Start 14-Day Free Trial</a>
                <Link href="/enquiry" className={BTN_GHOST}>Book a Demo</Link>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
                {["All features enabled", "Up to 3 users", "No credit card"].map((t) => (
                  <li key={t} className="flex items-center gap-2"><span aria-hidden="true" className="text-[#F58220]">●</span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="mx-auto w-full max-w-xl">
              <div className="rounded-t-2xl border-[10px] border-b-0 border-[#0e3a66] bg-[#0e3a66]">
                <DashboardMock />
              </div>
              <div className="mx-auto h-3 w-[108%] -translate-x-[4%] rounded-b-2xl bg-gradient-to-b from-[#9fb3cc] to-[#5d7694]" />
              <p className="mt-3 text-center text-xs text-white/60">Sample data, for illustration.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section aria-labelledby="features" className="container-page py-16">
        <h2 id="features" className="text-center text-3xl font-extrabold sm:text-4xl">Everything your sales and operations need, in one CRM</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-[#072B4E]/75">
          ZoidFlow is a sales CRM for small business and growing teams: customers, pipeline, quotations, invoices, orders and renewals, with GST built in.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ZOIDFLOW_FEATURES.map((f, i) => (
            <div key={f.title} className="rounded-2xl bg-white p-6 shadow-[0_10px_30px_-18px_rgba(7,43,78,0.4)] ring-1 ring-[#072B4E]/8">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#072B4E] text-lg font-extrabold text-[#F58220]" aria-hidden="true">{i + 1}</span>
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-[#072B4E]/75">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Gallery */}
      <section aria-labelledby="gallery" className="bg-white py-16">
        <div className="container-page">
          <h2 id="gallery" className="text-center text-3xl font-extrabold sm:text-4xl">See ZoidFlow in action</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-[#072B4E]/75">Illustrative screens in ZoidFlow&rsquo;s colours, with sample data. Start the free trial to see the live product.</p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY.map((g) => (
              <figure key={g.caption} role="img" aria-label={g.alt} className="flex flex-col gap-3">
                <div aria-hidden="true" className="flex-1">{g.mock}</div>
                <figcaption className="text-center text-sm font-semibold">{g.caption}</figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PICTURES.map((p) => (
              <figure key={p.src} className="overflow-hidden rounded-2xl shadow-[0_14px_40px_-20px_rgba(7,43,78,0.5)]">
                <Image src={p.src} alt={p.alt} width={1280} height={720} loading="lazy" sizes="(min-width: 768px) 33vw, 100vw" className="h-auto w-full" />
                <figcaption className="bg-[#072B4E] px-4 py-2.5 text-center text-sm font-semibold text-white">{p.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Features in detail */}
      <section aria-labelledby="detail" className="container-page py-16">
        <h2 id="detail" className="text-center text-3xl font-extrabold sm:text-4xl">Features in detail</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-[#072B4E]/75">A quotation and invoice software core in every plan, with WhatsApp CRM and automation from Growth.</p>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {ZOIDFLOW_COLUMNS.map((c, i) => (
            <div key={c.heading} className={`rounded-2xl p-6 ring-1 ring-[#072B4E]/10 ${i === 1 ? "bg-[#fff4ea]" : "bg-white"}`}>
              <h3 className="text-xl font-extrabold">{c.heading}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.items.map((item) => (
                  <li key={item} className="flex gap-2.5"><span aria-hidden="true" className="mt-0.5 text-[#F58220]">✓</span><span>{item}</span></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" aria-labelledby="pricing-heading" className="bg-white py-16">
        <div className="container-page">
          <h2 id="pricing-heading" className="text-center text-3xl font-extrabold sm:text-4xl">ZoidFlow plans and pricing</h2>
          <p className="mx-auto mb-8 mt-3 max-w-2xl text-center text-[#072B4E]/75">
            Prices are per user per month, excluding GST. The 3-year term carries the discount shown. The best CRM for an Indian business is the one your team uses, so start with the free trial.
          </p>
          <ZoidflowPricing />
        </div>
      </section>

      {/* Why */}
      <section aria-labelledby="why" className={`${NAVY} py-12 text-white`}>
        <div className="container-page">
          <h2 id="why" className="sr-only">Why ZoidFlow</h2>
          <ul className="grid gap-4 text-center sm:grid-cols-2 lg:grid-cols-5">
            {ZOIDFLOW_WHY.map((w) => (
              <li key={w} className="rounded-xl bg-white/8 px-4 py-5 text-sm font-semibold ring-1 ring-white/15">{w}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq" className="container-page py-16">
        <h2 id="faq" className="text-center text-3xl font-extrabold sm:text-4xl">ZoidFlow questions, answered</h2>
        <div className="mx-auto mt-8 max-w-3xl space-y-3">
          {ZOIDFLOW_FAQS.map((f) => (
            <details key={f.question} className="group rounded-xl bg-white px-5 py-4 ring-1 ring-[#072B4E]/10">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                {f.question}
                <span aria-hidden="true" className="text-xl text-[#F58220] transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[#072B4E]/80">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className={`${NAVY} text-white`}>
        <div className="container-page flex flex-col items-center gap-6 py-14 text-center lg:flex-row lg:justify-between lg:text-left">
          <div>
            <h2 className="!text-white text-3xl font-extrabold">Try ZoidFlow Free for <span className="text-[#F58220]">14 Days</span></h2>
            <p className="mt-2 text-white/80">Everything unlocked, up to 3 users, no credit card.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={ZOIDFLOW_TRIAL_URL} className={BTN_PRIMARY}>Start Free Trial</a>
            <Link href="/enquiry" className={BTN_GHOST}>Book a Demo</Link>
            <a href={ZOIDFLOW_APP_URL} className={BTN_GHOST}>Sign in</a>
          </div>
        </div>
      </section>

      {/* ZoidFlow legal and contact strip, above the site footer */}
      <section aria-label="ZoidFlow terms and contact" className="bg-[#F7F8FB] py-8 text-sm text-[#072B4E]/80">
        <div className="container-page flex flex-col gap-4 md:flex-row md:justify-between">
          <p>
            <strong>TechZoid Technologies Private Limited</strong>, New Delhi. Mon&ndash;Sat, 10 AM&ndash;7 PM IST.{" "}
            <a className="underline" href="mailto:info@zoidflow.com">info@zoidflow.com</a>
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {[
              ["ZoidFlow Terms", "https://zoidflow.com/terms.html"],
              ["Privacy", "https://zoidflow.com/privacy.html"],
              ["Refund", "https://zoidflow.com/refund.html"],
              ["Acceptable Use", "https://zoidflow.com/acceptable-use.html"],
            ].map(([label, href]) => (
              <li key={href}><a className="underline" href={href}>{label}</a></li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
