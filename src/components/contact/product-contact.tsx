"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { isProductPath, productNameFor, telHref, whatsappHref } from "@/lib/product-context";
import { isInternationalPath } from "@/lib/international-path";

/**
 * Call and WhatsApp, on the pages a paid click lands on.
 *
 * Three placements share one source of truth for the number, the link and the
 * product name: a line in the desktop utility bar, a slim row under the header on
 * a phone, and a sticky bar at the foot of a phone's screen.
 *
 * Every link here is an ordinary `tel:` or `wa.me` anchor. The page-wide click
 * listener (`ClickTracker`) counts them — once per click, with the page, the
 * product and the lead source — so nothing here fires an event of its own, and
 * a link added tomorrow is counted without anyone remembering to.
 */

const subscribe = () => () => {};

/**
 * The product's own name where the page states one, else one worked out from the
 * address. Read through `useSyncExternalStore`, whose server snapshot is the
 * address-derived name, so the server render and hydration agree and the page's
 * own name takes over straight after.
 */
function useProductName(): string {
  const pathname = usePathname();
  return useSyncExternalStore(
    subscribe,
    () => document.querySelector<HTMLElement>("[data-product-name]")?.dataset.productName?.trim() || productNameFor(pathname),
    () => productNameFor(pathname),
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
      <path d="M6.6 3h2.1l1 3.9-1.4 1.1a8.5 8.5 0 0 0 3.8 3.8l1.1-1.4 3.9 1v2.1A2.5 2.5 0 0 1 14.6 16 11.6 11.6 0 0 1 4 5.4 2.5 2.5 0 0 1 6.6 3z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 2a8 8 0 0 0-6.9 12l-1 3.6 3.7-1A8 8 0 1 0 10 2zm4.2 11.2c-.2.5-1 1-1.5 1-.4.1-.9.1-1.5-.1a9 9 0 0 1-4.2-3.6c-.3-.5-1-1.5-1-2.5s.5-1.4.7-1.7c.2-.2.4-.2.6-.2h.4c.1 0 .3 0 .4.3l.7 1.5c.1.1 0 .3 0 .4l-.3.4-.2.2c-.1.1-.2.3-.1.5.5.8 1.2 1.5 2 1.9.2.1.4.1.5 0l.6-.7c.1-.2.3-.2.5-.1l1.5.7c.2.1.3.2.3.3.1.2.1.6-.1 1z" />
    </svg>
  );
}

type Props = { phone: string | null; display: string | null; /** The host the visitor is on, for the WhatsApp message. */ host?: string };

/** In the dark utility bar, large screens. */
export function HeaderContactLinks({ phone, display, host }: Props) {
  const pathname = usePathname();
  const product = useProductName();
  const tel = telHref(phone);
  const wa = whatsappHref(phone, product, pathname, host);
  if (!isProductPath(pathname) || (!tel && !wa)) return null;
  return (
    <ul className="mr-auto flex items-center gap-5" aria-label="Contact sales">
      {tel ? (
        <li>
          <a href={tel} data-product={product} className="inline-flex items-center gap-1.5 font-medium text-white hover:underline">
            <PhoneIcon />
            Call {display ?? phone}
          </a>
        </li>
      ) : null}
      {wa ? (
        <li>
          <a href={wa} data-product={product} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-white hover:underline">
            <WhatsAppIcon />
            WhatsApp
          </a>
        </li>
      ) : null}
    </ul>
  );
}

/** A slim row under the header on a phone or tablet. */
export function HeaderContactStrip({ phone, display, host }: Props) {
  const pathname = usePathname();
  const product = useProductName();
  const tel = telHref(phone);
  const wa = whatsappHref(phone, product, pathname, host);
  if (!isProductPath(pathname) || (!tel && !wa)) return null;
  return (
    <div className="border-t border-line bg-surface-muted lg:hidden">
      <ul className="container-page flex h-10 items-center justify-between gap-4 text-[16px]" aria-label="Contact sales">
        {tel ? (
          <li>
            <a href={tel} data-product={product} className="inline-flex items-center gap-1.5 font-medium text-accent-700">
              <PhoneIcon />
              Call {display ?? phone}
            </a>
          </li>
        ) : null}
        {wa ? (
          <li>
            <a href={wa} data-product={product} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-accent-700">
              <WhatsAppIcon />
              WhatsApp us
            </a>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

/**
 * The sticky bar at the foot of a phone's screen.
 *
 * It steps out of the way of the two things it must never cover: the quote form
 * (hidden while any part of `#quote` is on screen, so the submit button is never
 * under it) and the cookie banner (hidden while that is shown, since both want the
 * bottom edge). A spacer the same height sits at the end of the page so the last
 * of the content can still be scrolled clear of it.
 */
export function MobileContactBar({ phone, host }: { phone: string | null; host?: string }) {
  const pathname = usePathname();
  const product = useProductName();
  const [formVisible, setFormVisible] = useState(false);
  const [bannerShown, setBannerShown] = useState(false);

  useEffect(() => {
    const form = document.getElementById("quote");
    if (!form || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => setFormVisible(entries.some((entry) => entry.isIntersecting)), {
      // A margin below the viewport: hidden slightly before the form reaches the
      // bottom edge, not at the moment it is already underneath.
      rootMargin: "0px 0px 96px 0px",
    });
    observer.observe(form);
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    const check = () => setBannerShown(Boolean(document.querySelector('[aria-label="Cookies and analytics"]')));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname]);

  const tel = telHref(phone);
  const wa = whatsappHref(phone, product, pathname, host);
  if (!isProductPath(pathname) || (!tel && !wa)) return null;

  const hidden = formVisible || bannerShown;
  return (
    <>
      <div aria-hidden="true" className="h-16 md:hidden" />
      <nav
        aria-label="Call or WhatsApp"
        hidden={hidden}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 p-2 backdrop-blur md:hidden"
      >
        <ul className="mx-auto flex max-w-md gap-2">
          {isInternationalPath(pathname) ? (
            /*
              The international page's sticky bar asks for a quote rather than a call: a
              visitor in another country is not about to dial an Indian number from an advert.
              It scrolls to the form (`#quote`), which the page's own quote buttons also do, so
              the click is counted as the same quote-button click.
            */
            <li className="flex-1">
              <a href="#quote" className="flex h-11 items-center justify-center rounded-(--radius-md) bg-accent-700 text-[16.5px] font-semibold text-white">
                Get a quote
              </a>
            </li>
          ) : tel ? (
            <li className="flex-1">
              <a href={tel} data-product={product} className="flex h-11 items-center justify-center gap-2 rounded-(--radius-md) bg-accent-700 text-[16.5px] font-semibold text-white">
                <PhoneIcon />
                Call
              </a>
            </li>
          ) : null}
          {wa ? (
            <li className="flex-1">
              <a href={wa} data-product={product} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-(--radius-md) border border-accent-700 text-[16.5px] font-semibold text-accent-700">
                <WhatsAppIcon />
                WhatsApp
              </a>
            </li>
          ) : null}
        </ul>
      </nav>
    </>
  );
}
