"use client";

import type { ReactNode } from "react";

import { QUOTE_PRODUCT_EVENT } from "@/lib/quote-preselect";

/**
 * A button that scrolls to the page's quote form, with the product already chosen.
 *
 * An ordinary `#quote` anchor, so it works with scripting off. On click it also
 * tells the form which product was meant (the form listens for the event), and
 * puts the product in the address so a reload or a shared link keeps it.
 */
export function QuoteJumpLink({ product, children }: { product?: string; children: ReactNode }) {
  return (
    <a
      href="#quote"
      onClick={() => {
        if (!product) return;
        // The landing form's product is a controlled list: it listens for this.
        window.dispatchEvent(new CustomEvent(QUOTE_PRODUCT_EVENT, { detail: product }));
        // The compact form's "what you need" is a free-text line: fill it if empty.
        const line = document.querySelector<HTMLInputElement>('#quote input[name="lines.0.description"]');
        if (line && !line.value) line.value = product;
      }}
      className="inline-flex h-12 items-center justify-center rounded-(--radius-md) bg-accent-700 px-6 text-[16.5px] font-semibold text-white hover:bg-accent-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700"
    >
      {children}
    </a>
  );
}
