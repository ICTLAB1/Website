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
  publisherFacts,
}: {
  name: string;
  variants: Variant[];
  deliveryNotes: string | null;
  supportNotes: string | null;
  /** Rows read from the publisher's own page (see `content/product-facts`), shown first. */
  publisherFacts?: Array<[string, string]>;
}) {
  const licences = [...new Set(variants.map((variant) => LICENCE_LABEL[variant.licenceType]).filter(Boolean))];
  const terms = [...new Set(variants.map((variant) => formatTerm(variant.termMonths)))];
  /*
   * A row appears only where the record or the publisher says something. "Confirmed on your quotation" and
   * "Procurement support is included" said nothing about the product, so they are gone: a row is left out
   * rather than filled with filler.
   */
  const rows: Array<[string, string]> = [...(publisherFacts ?? [])];
  if (licences.length > 0) rows.push(["Licence type", licences.join(", ")]);
  if (terms.length > 0) rows.push(["Billing", `${terms.join(" / ")} term, invoiced with GST`]);
  const delivery = firstSentence(deliveryNotes, "");
  if (delivery) rows.push(["Delivery", delivery]);
  const support = firstSentence(supportNotes, "");
  if (support) rows.push(["Support", support]);
  if (rows.length === 0) return null;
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
 * "What is <product>?": three or four sentences of product facts from the publisher's own page. A product with
 * no such facts gets no box at all: repeating the quick answer's opening line under another heading added nothing.
 */
export function DirectAnswer({ name, paragraphs }: { name: string; paragraphs: string[] }) {
  if (paragraphs.length === 0) return null;
  return (
    <section aria-labelledby="direct-answer" className="mt-6 max-w-2xl rounded-(--radius-lg) border border-line bg-surface-muted p-5">
      <h2 id="direct-answer" className="text-[1.1rem] font-semibold text-graphite-900">
        What is {name}?
      </h2>
      {paragraphs.map((text) => (
        <p key={text} className="mt-2 text-[17.5px] leading-relaxed text-graphite-900">
          {text}
        </p>
      ))}
    </section>
  );
}
