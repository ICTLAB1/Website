"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { isInternationalPath } from "@/lib/international-path";
import { productNameFor } from "@/lib/product-context";
import { INDIA_WHATSAPP_DIGITS } from "@/lib/region";

/**
 * A click-to-chat WhatsApp button on every page of the Indian site, the way the UAE site has one.
 *
 * A plain link to wa.me with the sales number and a first line already typed, so it needs no script to
 * work. The line names the page's product where there is one and the page's address (a path only, never a
 * query string), so the person answering knows what the chat is about. It sits bottom left: the chat
 * assistant takes the bottom right, and on a phone it clears the call and WhatsApp bar a product page
 * shows along the bottom. The page-wide click listener counts the click like every other wa.me link.
 *
 * Not on the international landing pages, which ask for a quote rather than a call and keep their own bar.
 */
const subscribe = () => () => {};

export function IndiaWhatsAppButton() {
  const pathname = usePathname();
  // The product's own name where the page states one, else one worked out from the address.
  const product = useSyncExternalStore(
    subscribe,
    () => document.querySelector<HTMLElement>("[data-product-name]")?.dataset.productName?.trim() || productNameFor(pathname),
    () => productNameFor(pathname),
  );
  if (isInternationalPath(pathname)) return null;

  const path = (pathname ?? "").split(/[?#]/)[0] ?? "";
  const from = path && path !== "/" ? ` (from techzoidtechnologies.com${path})` : "";
  const text =
    product === "your products"
      ? `Hi TechZoid, I would like to ask about software licensing for my business${from}`
      : `Hi TechZoid, I'd like a quote for ${product}${from}`;

  return (
    <a
      href={`https://wa.me/${INDIA_WHATSAPP_DIGITS}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      data-product={product}
      aria-label="Chat with TechZoid on WhatsApp, +91 97114 92098"
      className="fixed bottom-20 left-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#0f7a6e] px-4 text-[15px] font-semibold text-white shadow-lg transition-colors hover:bg-[#0c6359] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f7a6e] md:bottom-5 md:left-3 print:hidden"
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 32 32" fill="currentColor">
        <path d="M16.04 3C8.86 3 3.03 8.8 3.03 15.95c0 2.28.6 4.5 1.74 6.46L3 29l6.78-1.74a13.03 13.03 0 0 0 6.26 1.6h.01c7.17 0 13-5.8 13-12.95C29.05 8.8 23.2 3 16.04 3Zm0 23.65h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.23-4.02 1.03 1.07-3.9-.26-.4a10.6 10.6 0 0 1-1.63-5.7c0-5.9 4.83-10.7 10.76-10.7 2.87 0 5.57 1.12 7.6 3.13a10.6 10.6 0 0 1 3.15 7.58c0 5.9-4.83 10.69-10.76 10.69Zm5.9-8c-.32-.16-1.9-.94-2.2-1.04-.3-.1-.51-.16-.73.16-.21.32-.83 1.04-1.02 1.26-.19.21-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6a9.7 9.7 0 0 1-1.79-2.2c-.19-.32-.02-.5.14-.66.14-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.85.4-.3.32-1.12 1.09-1.12 2.66s1.15 3.09 1.3 3.3c.16.21 2.26 3.44 5.47 4.83.76.33 1.36.52 1.83.67.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.53.27-.75.27-1.4.19-1.53-.08-.13-.3-.21-.62-.37Z" />
      </svg>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
