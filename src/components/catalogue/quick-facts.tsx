import { formatTerm } from "@/lib/money";

type Variant = { licenceType: string; termMonths: number | null };

const LICENCE_LABEL: Record<string, string> = {
  SUBSCRIPTION_ANNUAL: "Named-user subscription",
  SUBSCRIPTION_MONTHLY: "Named-user subscription",
  PERPETUAL: "Perpetual licence",
  VOLUME: "Volume licence",
  CSP: "Cloud subscription (CSP)",
  OEM: "OEM licence",
  EDUCATION: "Education licence",
  MAINTENANCE: "Maintenance plan",
};

/** The first sentence of a note, so a long delivery paragraph becomes one line of fact. */
function firstSentence(text: string | null | undefined, fallback: string): string {
  const value = (text ?? "").trim();
  if (!value) return fallback;
  const match = value.match(/^.*?[.!?](?=\s|$)/);
  return match ? match[0] : value;
}

/**
 * "Quick facts": four plain lines (licence type, billing, delivery, support) taken from the
 * product's own record, in a definition list a search engine or an AI assistant can lift
 * whole. Nothing is typed here that the product record does not say; where the record is
 * silent the line says the quotation confirms it.
 */
export function QuickFacts({
  name,
  variants,
  deliveryNotes,
  supportNotes,
}: {
  name: string;
  variants: Variant[];
  deliveryNotes: string | null;
  supportNotes: string | null;
}) {
  const licences = [...new Set(variants.map((variant) => LICENCE_LABEL[variant.licenceType]).filter(Boolean))];
  const terms = [...new Set(variants.map((variant) => formatTerm(variant.termMonths)))];
  const rows: Array<[string, string]> = [
    ["Licence type", licences.length > 0 ? licences.join(", ") : "Confirmed on your quotation"],
    ["Billing", terms.length > 0 ? `${terms.join(" / ")} term, invoiced with GST` : "Invoiced with GST"],
    ["Delivery", firstSentence(deliveryNotes, "Delivery timeline is confirmed on the quotation.")],
    ["Support", firstSentence(supportNotes, "Procurement support is included; deployment and managed support are available separately.")],
  ];
  return (
    <section aria-labelledby="quick-facts" className="mt-6 max-w-2xl rounded-(--radius-lg) border border-line bg-white p-5">
      <h2 id="quick-facts" className="text-[1.1rem] font-semibold text-graphite-900">
        {name}: quick facts
      </h2>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-[16.5px] sm:grid-cols-[9rem_1fr]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium text-ink-500">{label}</dt>
            <dd className="text-graphite-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * A 40–60 word direct answer for a product that has no written answer of its own: what it is,
 * and either its catalogue price or an invitation to ask for today's price. It never states a
 * figure it was not given.
 */
export function DirectAnswer({ name, shortDescription, priceLine }: { name: string; shortDescription: string; priceLine: string | null }) {
  const lead = shortDescription.trim().replace(/\.?$/, ".");
  const price = priceLine ?? `For today's price on ${name}, request a quote and we will reply with a written quotation.`;
  const close = "TechZoid supplies it with a GST invoice and procurement support.";
  const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
  let text = `${lead} ${price} ${close}`;
  if (words(text) > 60) text = `${lead} ${price}`;
  if (words(text) > 60) text = text.split(/\s+/).slice(0, 60).join(" ").replace(/[,;:]?$/, ".");
  return (
    <section aria-labelledby="direct-answer" className="mt-6 max-w-2xl rounded-(--radius-lg) border border-line bg-surface-muted p-5">
      <h2 id="direct-answer" className="text-[1.1rem] font-semibold text-graphite-900">
        What is {name}?
      </h2>
      <p className="mt-2 text-[17.5px] leading-relaxed text-graphite-900">{text}</p>
    </section>
  );
}
