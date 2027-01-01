"use client";

import { usePathname } from "next/navigation";
import { useActionState, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";

import { submitChatQuestion } from "@/app/requirement/chat-action";
import { AttributionFields } from "@/components/analytics/attribution-fields";
import {
  Field,
  FormError,
  FormStateProvider,
  Honeypot,
  Input,
  Textarea,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useRequirementConversion } from "@/components/enquiry/use-requirement-conversion";
import { CHAT_HOURS_LABEL, chatIsOpen } from "@/lib/chat-hours";
import { isInternationalPath } from "@/lib/international-path";
import { INDIA_WHATSAPP_DIGITS } from "@/lib/region";
import type { RequirementState } from "@/lib/rfq";

/**
 * A simple chat box on the Indian site, with no outside chat service behind it.
 *
 * A visitor leaves a name, a mobile number and a question. It is saved as an enquiry (so the CRM and sales both see it)
 * and our team answers by phone or WhatsApp. It is open 10 am to 7 pm India time, Monday to Saturday; outside those
 * hours it says so, promises only a reply on the next working day, and offers WhatsApp.
 */
const subscribe = () => () => {};

function Send() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      progress={pending}
      className="w-full"
    >
      {pending ? "Sending…" : "Send question"}
    </Button>
  );
}

export function SiteChat() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState<RequirementState, FormData>(
    submitChatQuestion,
    { status: "idle" },
  );
  useRequirementConversion(state, "site_chat", false);
  const [values, setValues] = useState<Record<string, string>>({});
  // Read from the visitor's clock on the client only, so the server's render never disagrees with it.
  const online = useSyncExternalStore(
    subscribe,
    () => chatIsOpen(),
    () => false,
  );

  if (isInternationalPath(pathname)) return null;

  const bind = (name: string) => ({
    name,
    value: values[name] ?? "",
    onChange: (event: { target: { value: string } }) =>
      setValues((previous) => ({ ...previous, [name]: event.target.value })),
  });
  const whatsapp = `https://wa.me/${INDIA_WHATSAPP_DIGITS}?text=${encodeURIComponent("Hi TechZoid, I have a question about software licensing.")}`;

  return (
    <div className="fixed bottom-36 left-4 z-40 print:hidden md:bottom-20 md:left-3">
      {open ? (
        <div
          role="dialog"
          aria-label="Chat with us"
          className="mb-3 w-[min(22rem,calc(100vw-2rem))] rounded-(--radius-lg) border border-line bg-white p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[1.05rem] font-bold text-graphite-900">
                Ask us a question
              </p>
              <p className="text-label text-ink-600">
                {online ? "We are online now." : "We are away right now."} Chat
                hours: {CHAT_HOURS_LABEL}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="text-[1.3rem] leading-none text-ink-500 hover:text-graphite-900"
            >
              ×
            </button>
          </div>

          {state.status === "success" && state.reference ? (
            <div role="status" className="mt-3 text-body text-ink-700">
              <p className="font-semibold text-graphite-900">
                Thank you. We have your question.
              </p>
              <p className="mt-1">
                {state.message}{" "}
                {online
                  ? "Our team will answer by phone or WhatsApp."
                  : "We will reply on the next working day."}
              </p>
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-10 items-center rounded-(--radius-md) bg-[#0f7a6e] px-4 text-[15px] font-semibold text-white hover:bg-[#0c6359]"
              >
                Continue on WhatsApp
              </a>
            </div>
          ) : (
            <form
              action={formAction}
              className="mt-3 space-y-3"
              aria-label="Chat question"
            >
              <input
                type="hidden"
                name="sourcePage"
                value={pathname ?? ""}
                readOnly
              />
              <AttributionFields />
              <Honeypot />
              {online ? null : (
                <p className="rounded-(--radius-md) bg-surface-muted p-2 text-label text-ink-700">
                  Our team is away. Leave your question and we will reply on the
                  next working day, or{" "}
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline"
                  >
                    message us on WhatsApp
                  </a>
                  .
                </p>
              )}
              {state.status === "error" && state.message ? (
                <FormError>{state.message}</FormError>
              ) : null}
              <FormStateProvider fieldErrors={state.fieldErrors ?? {}}>
                <Field label="Your name" name="contactName" required>
                  <Input
                    {...bind("contactName")}
                    required
                    maxLength={120}
                    autoComplete="name"
                  />
                </Field>
                <Field label="Mobile number" name="contactPhone" required>
                  <Input
                    {...bind("contactPhone")}
                    type="tel"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="98765 43210"
                  />
                </Field>
                <Field label="Your question" name="question" required>
                  <Textarea
                    {...bind("question")}
                    required
                    rows={3}
                    maxLength={1000}
                  />
                </Field>
              </FormStateProvider>
              <Send />
            </form>
          )}
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-shop-blue-700 px-4 text-[15px] font-semibold text-white shadow-lg transition-colors hover:bg-shop-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shop-blue-700"
      >
        <span>Chat with us</span>
      </button>
    </div>
  );
}
