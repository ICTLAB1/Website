"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { QUOTE_PRODUCT_EVENT } from "@/lib/quote-preselect";

/**
 * A button that scrolls to the page's quote form, with the product already chosen.
 *
 * An ordinary `#quote` anchor, so it works with scripting off. On click it also
 * tells the form which product was meant (the form listens for the event), and
 * puts the product in the address so a reload or a shared link keeps it.
 *
 * Not every page has a quote form to scroll to (a pricing page built from blocks does not). There the
 * button used to do nothing at all. It now opens the general "Tell us what you need" form, with the
 * product already filled in, so a button that promises a quote always leads somewhere.
 */
export function QuoteJumpLink({ product, children }: { product?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <a
      href="#quote"
      onClick={(event) => {
        const form = document.getElementById("quote");
        if (!form) {
          event.preventDefault();
          const query = product ? `?product=${encodeURIComponent(product)}` : "";
          router.push(`/requirement${query}`);
          return;
        }
        if (product) {
          // The landing form's product is a controlled list: it listens for this.
          window.dispatchEvent(new CustomEvent(QUOTE_PRODUCT_EVENT, { detail: product }));
          // The compact form's "what you need" is a free-text line: fill it if empty.
          const line = form.querySelector<HTMLInputElement>('input[name="lines.0.description"]');
          if (line && !line.value) line.value = product;
        }
        /*
         * Scroll there ourselves and land in the form. The form can be thousands of pixels down, and a
         * page still loading images moves it while the browser is jumping, so it is scrolled to again
         * once things settle, and the first empty box is focused so the visitor can see where they are.
         */
        event.preventDefault();
        const go = () => form.scrollIntoView({ behavior: "smooth", block: "start" });
        go();
        window.history.replaceState(null, "", "#quote");
        window.setTimeout(() => {
          if (Math.abs(form.getBoundingClientRect().top) > 160) go();
          const box = form.querySelector<HTMLInputElement>("input:not([type=hidden]):not([value]):not([tabindex='-1']), input:not([type=hidden])");
          box?.focus({ preventScroll: true });
        }, 700);
      }}
      className="inline-flex h-12 items-center justify-center rounded-(--radius-md) bg-accent-700 px-6 text-[16.5px] font-semibold text-white hover:bg-accent-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700"
    >
      {children}
    </a>
  );
}
