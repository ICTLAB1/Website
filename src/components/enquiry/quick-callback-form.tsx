"use client";

import { usePathname } from "next/navigation";
import { useActionState, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";

import { AttributionFields } from "@/components/analytics/attribution-fields";
import { useRequirementConversion } from "@/components/enquiry/use-requirement-conversion";
import { Button } from "@/components/ui/button";
import { Field, FormError, FormStateProvider, Honeypot, Input } from "@/components/ui/form";
import { submitQuickEnquiry } from "@/app/requirement/callback-action";
import { productNameFor } from "@/lib/product-context";
import { INDIA_WHATSAPP_DIGITS } from "@/lib/region";
import type { RequirementState } from "@/lib/rfq";

/**
 * The quick enquiry: name, mobile, product. Answered on WhatsApp or by a call back.
 *
 * For the visitor who will not fill in a company, a GSTIN and a seat count to ask what something costs.
 * It is an ordinary enquiry (see `submitQuickEnquiry`): same reference, same list, same CRM lead. The
 * product is filled in from the page: the page's own product name where it states one, else one worked
 * out from the address, and left for the visitor to type on a page that is about nothing in particular.
 *
 * Two buttons, one form. "Call me back" and "Get price on WhatsApp" both save the enquiry; the second then
 * offers a WhatsApp link with the name and product already typed, because a browser will not let a page
 * open a chat after an asynchronous save without a click.
 */

const subscribe = () => () => {};

function Buttons({ row }: { row: boolean }) {
  const { pending: busy, data } = useFormStatus();
  const asked = data?.get("channel");
  return (
    <div className={`flex flex-col gap-2 ${row ? "sm:flex-row" : ""}`}>
      <Button type="submit" name="channel" value="whatsapp" disabled={busy} progress={busy && asked === "whatsapp"} className={row ? "sm:flex-1" : ""}>
        {busy && asked === "whatsapp" ? "Sending…" : "Get price on WhatsApp"}
      </Button>
      <Button type="submit" name="channel" value="callback" variant="outline" disabled={busy} progress={busy && asked === "callback"} className={row ? "sm:flex-1" : ""}>
        {busy && asked === "callback" ? "Sending…" : "Call me back"}
      </Button>
    </div>
  );
}

export function QuickCallbackForm({ className = "", layout = "stacked", product }: { className?: string; /** A product to prefill, where the page is not about one (a comparison column, say). */ product?: string; /** "row": the three fields side by side from the small breakpoint up, for a wide place such as the footer. */ layout?: "stacked" | "row" }) {
  const row = layout === "row";
  const pathname = usePathname();
  const pageProduct = useSyncExternalStore(
    subscribe,
    () => document.querySelector<HTMLElement>("[data-product-name]")?.dataset.productName?.trim() || productNameFor(pathname),
    () => productNameFor(pathname),
  );
  const suggested = product ?? (pageProduct === "your products" ? "" : pageProduct);

  const [state, formAction] = useActionState<RequirementState, FormData>(submitQuickEnquiry, { status: "idle" });
  useRequirementConversion(state, "quick_callback", false);

  // Controlled, because React clears an uncontrolled form after every action, refusals included.
  const [values, setValues] = useState<Record<string, string>>({});
  // The product the visitor typed, or else the one the page suggests.
  const current = (name: string) => values[name] ?? (name === "product" ? suggested : "");
  const bind = (name: string) => ({
    name,
    value: current(name),
    onChange: (event: { target: { value: string } }) => setValues((previous) => ({ ...previous, [name]: event.target.value })),
  });

  if (state.status === "success" && state.reference) {
    const name = current("contactName").trim();
    const text = `Hi TechZoid, I'm ${name || "a customer"}. Please send me the price for ${current("product").trim()}. (Enquiry ${state.reference})`;
    return (
      <div role="status" className={className}>
        <h3 className="text-[1.15rem] font-semibold text-graphite-900">Thank you. We have your request.</h3>
        <p className="mt-2 text-body leading-relaxed text-ink-600">
          {state.message} Our licensing team will get back to you in working hours, normally within one working day.
        </p>
        <a
          href={`https://wa.me/${INDIA_WHATSAPP_DIGITS}?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex h-11 items-center justify-center rounded-(--radius-md) bg-[#0f7a6e] px-5 text-[15.5px] font-semibold text-white hover:bg-[#0c6359]"
        >
          Continue on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form action={formAction} className={`relative space-y-4 ${className}`} aria-label="Quick enquiry">
      <input type="hidden" name="sourcePage" value={pathname ?? ""} readOnly />
      <AttributionFields />
      <Honeypot />

      {state.status === "error" && state.message ? <FormError>{state.message}</FormError> : null}

      <FormStateProvider fieldErrors={state.fieldErrors ?? {}}>
        <div className={`grid gap-3 ${row ? "sm:grid-cols-3" : ""}`}>
          <Field label="Your name" name="contactName" required>
            <Input {...bind("contactName")} required maxLength={120} autoComplete="name" />
          </Field>
          <Field label="Mobile number" name="contactPhone" required>
            <Input {...bind("contactPhone")} type="tel" required autoComplete="tel" inputMode="tel" placeholder="97114 92098" />
          </Field>
          <Field label="Product" name="product" required>
            <Input {...bind("product")} required maxLength={200} autoComplete="off" />
          </Field>
        </div>
      </FormStateProvider>

      <Buttons row={row} />
      <p className="text-label text-ink-500">
        Sending this places no order and commits you to nothing. We use your number only to answer this enquiry.
      </p>
    </form>
  );
}
