"use client";

import { useEffect } from "react";

import { readTouches } from "@/lib/attribution-client";
import { leadSource } from "@/lib/lead-source";
import { isProductPath, productNameFor } from "@/lib/product-context";

/**
 * Counts taps on phone, WhatsApp and email links and on quote buttons.
 *
 * One listener for the whole page rather than a handler on each link, because
 * these links come from many places — the header, the footer, a CMS block, a
 * configured social link — and an editor can add another tomorrow. Fires only
 * on a click, never on load, and sends the page path, the product the page is
 * about and where the visitor came from (the same label the sales email shows):
 * not the number, not the link, not who clicked. One event per click — a single
 * listener, in the capture phase, on the nearest link.
 *
 * `gtag` exists only where the tag was loaded (public pages), so on a signed-in
 * path this does nothing, by design.
 */
const WHATSAPP_HOSTS = new Set(["wa.me", "api.whatsapp.com", "web.whatsapp.com", "whatsapp.com", "www.whatsapp.com"]);

export function kindOf(href: string): "click_to_call" | "click_whatsapp" | null {
  const value = href.trim().toLowerCase();
  if (value.startsWith("tel:")) return "click_to_call";
  if (value.startsWith("whatsapp:")) return "click_whatsapp";
  try {
    const url = new URL(value, "https://placeholder.invalid");
    if (WHATSAPP_HOSTS.has(url.hostname)) return "click_whatsapp";
  } catch {
    // Not a URL; not ours.
  }
  return null;
}

/**
 * Every GA4 event one click should send.
 *
 * The two older names (`click_to_call`, `click_whatsapp`) stay because reports
 * and audiences already use them; the newer ones are the names the key events
 * are set up under. A quote button is anything marked `data-quote-cta`, a link
 * to the page's own `#quote` form, or a link to a quote page. None of them
 * carries the number, the address or anything typed by the visitor.
 */
const QUOTE_PATHS = /^\/(enquiry|requirement|get-a-quote)(\/|$)/;

export function eventsFor(href: string, marked = false): string[] {
  const value = href.trim().toLowerCase();
  const events: string[] = [];
  const kind = kindOf(value);
  if (kind === "click_to_call") events.push("click_to_call", "phone_click");
  else if (kind === "click_whatsapp") events.push("click_whatsapp", "whatsapp_click");
  else if (value.startsWith("mailto:")) events.push("email_click");
  else if (marked || value.startsWith("#quote") || QUOTE_PATHS.test(value.split(/[?#]/)[0] ?? "")) {
    events.push("quote_cta_click");
  }
  return events;
}

/** The product the page (or the link itself) names, when it is a product page. */
function productFor(link: Element): { product?: string } {
  const own = link.getAttribute("data-product")?.trim();
  if (own) return { product: own };
  const stated = document.querySelector<HTMLElement>("[data-product-name]")?.dataset.productName?.trim();
  if (stated) return { product: stated };
  const path = window.location.pathname;
  return isProductPath(path) ? { product: productNameFor(path) } : {};
}

function currentLeadSourceLabel(): string {
  try {
    const { first, last } = readTouches();
    return leadSource(last, first).label;
  } catch {
    return "Direct / unknown";
  }
}

export function ClickTracker() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const marked = target.closest("[data-quote-cta]");
      const link = target.closest("a[href]") ?? marked;
      if (!link || typeof window.gtag !== "function") return;
      const events = eventsFor(link.getAttribute("href") ?? "", Boolean(marked));
      if (events.length === 0) return;
      const params = {
        page_path: window.location.pathname,
        ...productFor(link),
        lead_source_label: currentLeadSourceLabel(),
      };
      for (const name of events) window.gtag("event", name, params);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
