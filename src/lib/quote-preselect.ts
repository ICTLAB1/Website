/**
 * Choosing the product in the quote form from somewhere else on the page.
 *
 * A pure matcher, so the rule can be tested: the product a visitor means is one
 * of the form's own options, found case-insensitively and by the longest
 * overlap, and anything that matches none of them is ignored rather than
 * invented as an option.
 */

export const QUOTE_PRODUCT_EVENT = "tz:quote-product";

const norm = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The option that best matches `wanted`, or null. Exact match first, then containment either way. */
export function matchProductOption(options: readonly string[], wanted: string | null | undefined): string | null {
  const target = norm(wanted ?? "");
  if (!target) return null;
  const exact = options.find((option) => norm(option) === target);
  if (exact) return exact;
  const contained = options
    .filter((option) => {
      const o = norm(option);
      return o.length > 3 && (o.includes(target) || target.includes(o));
    })
    .sort((a, b) => norm(b).length - norm(a).length);
  return contained[0] ?? null;
}
