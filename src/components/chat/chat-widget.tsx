"use client";

import { useIsUaeSite } from "@/components/enquiry/uae-site";
import { trackGenerateLead } from "@/lib/analytics-events";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { postJson } from "@/lib/csrf-client";

/**
 * The site's chat assistant, floating on every public page.
 *
 * Rendered from the root layout, but only when the server has already
 * confirmed the assistant is configured — see `ChatWidgetGate`. This
 * component itself assumes it should render; it does not re-check
 * availability, and every message it sends can still fail server-side (rate
 * limit, a model outage), which it shows as a plain inline error rather than
 * pretending nothing went wrong.
 *
 * Hidden on `/admin` and `/account`: those are staff and signed-in customers,
 * not the anonymous visitor this widget exists to turn into a lead.
 */

/**
 * How far down the page the visitor has to scroll before the collapsed
 * button appears.
 *
 * Every hero on this site ends in a bank of calls to action — a button, a
 * search bar — sitting in the same bottom-right corner this widget is fixed
 * to. On a real phone, where the visible viewport is shorter than a desktop
 * one once the browser's own chrome is subtracted, the two landed on top of
 * each other: a real screenshot showed the button sitting directly over the
 * homepage's search field. Delaying the button until the visitor has moved
 * past that first screenful — a pattern most chat widgets use anyway — means
 * it can never collide with a hero's own controls, on this page or any other,
 * without this component having to know each page's layout.
 */
const REVEAL_AFTER_SCROLL_PX = 480;

/**
 * The pages where offering help is help rather than interruption.
 *
 * A visitor reading the careers page or a blog post is not deciding what to
 * buy, and a greeting there is a pop-up. These four are where somebody is
 * looking at a price: a product, the hardware catalogue, a quote page, or the
 * Microsoft plan hub with the comparison tables on it. The business asked for
 * an assistant that converts, and converting starts with not being resented.
 */
/*
 * `/enquiry`, not `/get-a-quote`.
 *
 * The third pattern here used to be `/^\/get-a-quote\//`, which matched
 * nothing: there is no such route on this site, and the trailing slash meant
 * it would not have matched even if there were. A dead entry in a list like
 * this is invisible — the greeting still appeared on the other three paths, so
 * nothing looked broken, and the one page where a visitor is furthest down the
 * funnel was the page that never got offered help.
 */
const INTENT_PATHS = [
  /^\/products\/[^/]+$/,
  /^\/hardware/,
  /^\/enquiry$/,
  /^\/microsoft-365$/,
];

/**
 * How long a visitor reads before being offered help.
 *
 * Long enough that they have looked at the page and formed a question;
 * short enough that they have not already left. The timer restarts on
 * navigation, so moving between two product pages does not accumulate.
 */
const GREETING_AFTER_MS = 20_000;

/**
 * One offer per visit, remembered for the tab.
 *
 * `sessionStorage`, not `localStorage`: a visitor who waved it away today
 * should not be re-greeted on every page of this visit, and a visitor who
 * comes back next week is a new conversation worth opening. Reads and writes
 * are wrapped because a private window with site data blocked throws on
 * access, and a chat widget is not worth a crashed page.
 */
const GREETED_KEY = "techzoid.assistant.greeted";

function alreadyGreeted(): boolean {
  try {
    return window.sessionStorage.getItem(GREETED_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberGreeted(): void {
  try {
    window.sessionStorage.setItem(GREETED_KEY, "1");
  } catch {
    /* Blocked storage is not a reason to fail. The offer simply repeats. */
  }
}

type Message = { role: "user" | "assistant"; content: string };

export function ChatWidget({
  assistantName,
  salesEmail,
  salesPhone,
}: {
  assistantName: string;
  salesEmail: string | null;
  salesPhone: string | null;
}) {
  const pathname = usePathname();
  const onUae = useIsUaeSite();
  const [open, setOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [greeting, setGreeting] = useState(false);
  /*
   * Issued by the server on the first turn and echoed back on the rest, so
   * the whole exchange lands on one stored row. Held in state rather than
   * storage: it is worth nothing after the tab closes, and a conversation id
   * that outlived the conversation would append today's questions to
   * yesterday's transcript.
   */
  const [conversationId, setConversationId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, pending]);

  // Only the collapsed button waits on this — once open, the panel stays up
  // regardless of scroll position, including if the visitor scrolls back to
  // the top with a conversation in progress.
  useEffect(() => {
    function onScroll() {
      setPastHero(window.scrollY > REVEAL_AFTER_SCROLL_PX);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /*
   * The offer of help, on a page where it is one.
   *
   * Deliberately not an auto-opened panel. On a phone the panel is most of
   * the screen, and a widget that covers the price somebody came to read is a
   * worse outcome than one nobody clicks. This is a line of text beside the
   * button: ignorable, dismissable, and one tap from a conversation.
   */
  useEffect(() => {
    if (open || messages.length > 0) return;
    if (!pathname || !INTENT_PATHS.some((pattern) => pattern.test(pathname)))
      return;
    if (alreadyGreeted()) return;

    const timer = window.setTimeout(() => {
      // Re-checked on fire: twenty seconds is long enough for the visitor to
      // have opened the panel themselves, or for another tab to have greeted.
      if (alreadyGreeted()) return;
      setGreeting(true);
      rememberGreeted();
    }, GREETING_AFTER_MS);

    return () => window.clearTimeout(timer);
  }, [pathname, open, messages.length]);

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/account"))
    return null;

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || pending) return;

    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setPending(true);
    setError(null);

    const result = await postJson<{
      reply: string;
      leadCaptured: boolean;
      conversationId: string | null;
    }>("/api/chat", {
      messages: next,
      conversationId,
      // The page the visitor was on when they opened the conversation, which
      // is most of what makes a transcript legible a month later.
      startedOn: pathname ?? null,
    });

    setPending(false);

    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setMessages([...next, { role: "assistant", content: result.data.reply }]);
    if (result.data.conversationId)
      setConversationId(result.data.conversationId);
    if (result.data.leadCaptured) {
      setLeadCaptured(true);
      // The server confirmed a lead from this conversation. Once per conversation.
      trackGenerateLead(result.data.conversationId ?? "chat", "chat_assistant");
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      {open ? (
        <div className="flex h-[32rem] max-h-[calc(100dvh-6rem)] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-(--radius-lg) border border-line bg-white shadow-[0_16px_40px_-16px_rgb(0_0_0/0.35)]">
          <div className="flex items-center justify-between border-b border-line bg-graphite-900 px-4 py-3">
            <div>
              <p className="text-body font-semibold text-white">
                {assistantName}
              </p>
              <p className="text-label text-white/70">
                Usually replies in a moment
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-full p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon />
            </button>
          </div>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.length === 0 ? (
              <p className="text-meta leading-relaxed text-ink-600">
                Hi, I&rsquo;m {assistantName}. Ask me about our software
                licensing{onUae ? "" : " or hardware"}, and I can point you in
                the right direction — or take your details for a call back.
              </p>
            ) : null}

            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.role === "user"
                    ? "flex justify-end"
                    : "flex justify-start"
                }
              >
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-(--radius-md) px-3 py-2 text-meta leading-relaxed ${
                    message.role === "user"
                      ? "bg-accent-700 text-white"
                      : "border border-line bg-surface-muted text-graphite-900"
                  }`}
                >
                  {message.content}
                </p>
              </div>
            ))}

            {pending ? (
              <div className="flex justify-start">
                <p className="rounded-(--radius-md) border border-line bg-surface-muted px-3 py-2 text-meta text-ink-500">
                  {assistantName} is typing…
                </p>
              </div>
            ) : null}

            {/*
              A failed turn is not the end of the conversation.

              The message above is deliberately vague, and has to be — what is
              actually wrong is usually a credential, and the state of this
              business's credentials is not something to publish on a public
              page. But a visitor reading one red line with nothing after it
              has been stopped rather than helped, and this widget exists to
              capture enquiries, not to lose them politely.

              So the same three ways through the footer carries, handed to this
              component when the page rendered: a quote form, an address, a
              number. None of them depends on the model, the key, or any
              further request succeeding, which is what makes them a fallback
              rather than a second thing to go wrong.
            */}
            {error ? (
              <div className="space-y-2 rounded-(--radius-md) bg-danger-50 px-3 py-2">
                <p className="text-label text-danger-700">{error}</p>
                <p className="text-label leading-relaxed text-ink-700">
                  In the meantime our team can pick this up directly:
                </p>
                <ul className="space-y-1 text-label leading-relaxed">
                  <li>
                    <Link
                      href="/enquiry"
                      className="font-semibold text-accent-700 underline hover:text-accent-800"
                    >
                      Request a quotation
                    </Link>
                  </li>
                  {salesEmail ? (
                    <li>
                      <a
                        href={`mailto:${salesEmail}`}
                        className="font-semibold text-accent-700 underline hover:text-accent-800"
                      >
                        {salesEmail}
                      </a>
                    </li>
                  ) : null}
                  {salesPhone ? (
                    <li>
                      <a
                        href={`tel:${salesPhone.replace(/[^\d+]/g, "")}`}
                        className="font-semibold text-accent-700 underline hover:text-accent-800"
                      >
                        {salesPhone}
                      </a>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            {leadCaptured ? (
              <p className="rounded-(--radius-md) border border-success-600/30 bg-success-50 px-3 py-2 text-label text-success-700">
                Thanks — your details are with our sales team.
              </p>
            ) : null}
          </div>

          <form
            onSubmit={send}
            className="flex items-center gap-2 border-t border-line p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type a message…"
              maxLength={2000}
              disabled={pending}
              className="h-10 flex-1 rounded-(--radius-md) border border-line-strong px-3 text-meta focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-700"
            />
            <button
              type="submit"
              disabled={pending || input.trim().length === 0}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-(--radius-md) bg-accent-700 text-white hover:bg-accent-800 active:bg-accent-900 disabled:opacity-40"
              aria-label="Send message"
            >
              <SendIcon />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex flex-col items-end gap-3">
          {/*
            `role="status"` and a polite live region, so a screen reader is
            told the offer arrived rather than having it appear silently —
            and `polite` rather than `assertive` because it must never
            interrupt what is being read.

            Focus stays where it is. Moving it here would wrench a visitor out
            of the page mid-sentence, which is the behaviour that makes people
            hate these things.
          */}
          {/*
            `pastHero` as well, for the reason the button waits on it: above
            that line this corner belongs to the hero's own calls to action,
            and a card there covers them on exactly the short viewports the
            scroll delay was added for.
          */}
          {greeting && pastHero ? (
            <div
              role="status"
              aria-live="polite"
              className="max-w-[17rem] rounded-(--radius-lg) border border-line bg-white p-4 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.3)]"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-meta leading-relaxed text-ink-700">
                  Hi — I&rsquo;m {assistantName}. Want me to check pricing or
                  availability on anything here?
                </p>
                <button
                  type="button"
                  onClick={() => setGreeting(false)}
                  className="-mr-1 -mt-1 grid h-6 w-6 shrink-0 place-items-center rounded text-ink-500 hover:text-graphite-900"
                  aria-label="Dismiss"
                >
                  <CloseIcon />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGreeting(false);
                  setOpen(true);
                }}
                className="mt-3 w-full rounded-(--radius-md) bg-accent-700 px-3 py-2 text-label font-semibold text-white hover:bg-accent-800 active:bg-accent-900"
              >
                Ask a question
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setGreeting(false);
              setOpen(true);
            }}
            className={`flex h-14 w-14 items-center justify-center rounded-full bg-accent-700 text-white shadow-[0_10px_28px_-8px_rgb(0_0_0/0.4)] transition-opacity duration-300 motion-reduce:transition-none hover:bg-accent-800 active:bg-accent-900 ${
              pastHero ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
            aria-label={`Chat with ${assistantName}`}
            // Out of the tab order until it is actually visible — otherwise a
            // keyboard user lands on an invisible button before reaching the
            // hero's own controls.
            tabIndex={pastHero ? 0 : -1}
          >
            <ChatIcon />
          </button>
        </div>
      )}
    </div>
  );
}

function ChatIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 12a8 8 0 1 1 3.2 6.4L4 20l1.2-3.6A7.96 7.96 0 0 1 4 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 4l10 10M14 4 4 14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 9h13M9 3l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
