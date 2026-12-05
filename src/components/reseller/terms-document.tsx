import { parseTerms } from "@/lib/reseller/terms-text";

/** The terms as a readable document. Used on the public page, in the application, and in the print view. */
export function TermsDocument({ body }: { body: string }) {
  return (
    <div className="space-y-3 text-[16px] leading-relaxed text-ink-800">
      {parseTerms(body).map((block, index) =>
        block.type === "h" ? (
          <h3 key={index} className="pt-3 text-[16.5px] font-semibold text-graphite-900">{block.text}</h3>
        ) : block.type === "li" ? (
          <ul key={index} className="list-disc space-y-1 pl-5">{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>
        ) : (
          <p key={index}>{block.text}</p>
        ),
      )}
    </div>
  );
}
