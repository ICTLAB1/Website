import type { BrandGuide, CategoryGuide, Faq } from "@/lib/content/guides";
import { uaeBody, uaeText } from "@/lib/uae-wording";

/**
 * The buying guides as the UAE site reads them.
 *
 * The guides were written for the Indian site. Here each heading, paragraph and question is turned into UAE
 * wording one sentence at a time (see `uaeText`): GST becomes UAE VAT, a GSTIN becomes a Tax Registration
 * Number, "in India" becomes "in the UAE", and a sentence that is only true in India (rupees, Delhi, tenders,
 * India's data law) is dropped whole. Nothing is added except the one sentence about recovering input VAT.
 */

const words = (text: string) => uaeText(text, { closer: false });

export function uaeFaqs(list: Faq[]): Faq[] {
  return list
    .map((faq) => ({ question: words(faq.question), answer: uaeBody(faq.answer) }))
    .filter((faq) => faq.question.trim() !== "" && faq.answer.trim() !== "");
}

export function uaeCategoryGuide(guide: CategoryGuide): CategoryGuide {
  return {
    ...guide,
    h1: words(guide.h1),
    title: words(guide.title),
    description: words(guide.description),
    intro: uaeBody(guide.intro),
    sections: guide.sections
      .map((section) => ({ heading: words(section.heading), markdown: uaeBody(section.markdown) }))
      .filter((section) => section.heading.trim() !== "" && section.markdown.trim() !== ""),
    products: guide.products.map((entry) => ({ ...entry, use: words(entry.use), whoFor: words(entry.whoFor) })),
    faqs: uaeFaqs(guide.faqs),
    related: guide.related.map((link) => ({ ...link, label: words(link.label) })).filter((link) => link.label.trim() !== ""),
  };
}

export function uaeBrandGuide(guide: BrandGuide): BrandGuide {
  return {
    ...guide,
    description: words(guide.description),
    intro: uaeBody(guide.intro),
    lines: guide.lines.map((line) => ({ name: line.name, use: words(line.use) })),
    choose: uaeBody(guide.choose),
    buying: uaeBody(guide.buying),
    faqs: uaeFaqs(guide.faqs),
    related: guide.related.map((link) => ({ ...link, label: words(link.label) })).filter((link) => link.label.trim() !== ""),
  };
}
