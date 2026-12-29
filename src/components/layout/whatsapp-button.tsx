import { UAE_CONTACT } from "@/lib/region";

/**
 * A click-to-chat WhatsApp button for the UAE site, on every page.
 *
 * It is a plain link to wa.me with the UAE sales number (+971 58 939 7239) and a short opening line, so it
 * needs no script. It sits at the bottom left: the chat assistant, when it is on, takes the bottom right,
 * and on a phone it clears the call and WhatsApp bar a product page shows along the bottom.
 */
export function WhatsAppButton() {
  const text = "Hi TechZoid, I would like to ask about software licensing for my business.";
  return (
    <a
      href={`https://wa.me/${UAE_CONTACT.whatsappDigits}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with TechZoid on WhatsApp, +971 58 939 7239"
      className="fixed bottom-20 left-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#0f7a6e] px-4 text-[15px] font-semibold text-white shadow-lg transition-colors hover:bg-[#0c6359] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f7a6e] md:bottom-5 md:left-3 print:hidden"
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 32 32" fill="currentColor">
        <path d="M16.04 3C8.86 3 3.03 8.8 3.03 15.95c0 2.28.6 4.5 1.74 6.46L3 29l6.78-1.74a13.03 13.03 0 0 0 6.26 1.6h.01c7.17 0 13-5.8 13-12.95C29.05 8.8 23.2 3 16.04 3Zm0 23.65h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.23-4.02 1.03 1.07-3.9-.26-.4a10.6 10.6 0 0 1-1.63-5.7c0-5.9 4.83-10.7 10.76-10.7 2.87 0 5.57 1.12 7.6 3.13a10.6 10.6 0 0 1 3.15 7.58c0 5.9-4.83 10.69-10.76 10.69Zm5.9-8c-.32-.16-1.9-.94-2.2-1.04-.3-.1-.51-.16-.73.16-.21.32-.83 1.04-1.02 1.26-.19.21-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6a9.7 9.7 0 0 1-1.79-2.2c-.19-.32-.02-.5.14-.66.14-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.85.4-.3.32-1.12 1.09-1.12 2.66s1.15 3.09 1.3 3.3c.16.21 2.26 3.44 5.47 4.83.76.33 1.36.52 1.83.67.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.53.27-.75.27-1.4.19-1.53-.08-.13-.3-.21-.62-.37Z" />
      </svg>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
