import { createHash } from "node:crypto";

/**
 * The reseller terms as text, and the small amount of logic around it.
 *
 * Kept free of the database so it can be tested: finding placeholders that
 * must be filled before anything is published, filling the {{tokens}} the text
 * draws from the site settings, turning the body into blocks to render, hashing
 * what was shown, and comparing a typed signature to the named signatory.
 */

/** [[like this]]: something a lawyer or the business has to fill in. A version containing any cannot be published. */
export function placeholdersIn(body: string): string[] {
  return [...body.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]!.trim());
}

export function fillTokens(body: string, vars: Record<string, string | null | undefined>): string {
  return body.replace(/\{\{(\w+)\}\}/g, (whole, key: string) => vars[key] ?? whole);
}

export type TermsBlock = { type: "h"; text: string } | { type: "p"; text: string } | { type: "li"; items: string[] };

/** "## Heading", blank-line paragraphs, and "- " or "1. " lines as a list. */
export function parseTerms(body: string): TermsBlock[] {
  const blocks: TermsBlock[] = [];
  for (const chunk of body.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const text = chunk.trim();
    if (!text) continue;
    if (text.startsWith("## ")) {
      blocks.push({ type: "h", text: text.slice(3).trim() });
      const rest = text.split("\n").slice(1).join("\n").trim();
      if (rest) blocks.push(...parseTerms(rest));
    } else if (text.split("\n").every((line) => /^(-|\d+\.|\([a-z]\))\s+/.test(line.trim()))) {
      blocks.push({ type: "li", items: text.split("\n").map((line) => line.trim().replace(/^(-|\d+\.|\([a-z]\))\s+/, "")) });
    } else {
      blocks.push({ type: "p", text: text.replace(/\n/g, " ") });
    }
  }
  return blocks;
}

/** SHA-256 of exactly the text shown. */
export function digestOf(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

const normalise = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

/** A typed signature must be the named signatory, ignoring case and spacing. */
export function namesMatch(typed: string, signatory: string | null | undefined): boolean {
  if (!signatory) return false;
  return normalise(typed) === normalise(signatory) && normalise(typed).length >= 2;
}
