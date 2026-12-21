"use client";

import { useState } from "react";

/** ZoidFlow plans. Prices are per user per month, excluding GST, as supplied by the product owner. */
export const ZOIDFLOW_PLANS = [
  {
    name: "Starter",
    tag: "A small team getting organised",
    yearly: 499,
    threeYear: 424,
    minUsers: 1,
    discount: "15%",
    support: "Email support",
    pitch: "The essentials: customers, pipeline, quotations, invoices and tasks.",
    popular: false,
  },
  {
    name: "Growth",
    tag: "Growing sales teams that need automation",
    yearly: 999,
    threeYear: 799,
    minUsers: 3,
    discount: "20%",
    support: "Priority email support",
    pitch: "WhatsApp, auto follow-ups, renewals, orders, payment collection and reports.",
    popular: true,
  },
  {
    name: "Enterprise",
    tag: "Full sales and operations engine, any size",
    yearly: 1499,
    threeYear: 1124,
    minUsers: 5,
    discount: "25%",
    support: "Priority support with a named contact, plus onboarding and data-import help",
    pitch: "Everything: campaigns, lead capture, price book, AI assistant, incentives and multi-company.",
    popular: false,
  },
] as const;

const TRIAL = "https://app.zoidflow.com/?start=trial";
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** The pricing cards with the "Billed yearly / Billed 3-yearly" switch. */
export function ZoidflowPricing() {
  const [threeYear, setThreeYear] = useState(false);

  return (
    <div>
      <div className="mx-auto flex w-fit rounded-full bg-[#072B4E]/8 p-1" role="group" aria-label="Billing term">
        {[
          { label: "Billed yearly", value: false },
          { label: "Billed 3-yearly", value: true },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={threeYear === option.value}
            onClick={() => setThreeYear(option.value)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              threeYear === option.value ? "bg-[#072B4E] text-white" : "text-[#072B4E] hover:bg-white"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {ZOIDFLOW_PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`relative flex flex-col rounded-3xl p-7 shadow-[0_10px_40px_-18px_rgba(7,43,78,0.35)] ${
              plan.popular ? "bg-[#072B4E] text-white ring-2 ring-[#F58220]" : "bg-white text-[#072B4E] ring-1 ring-[#072B4E]/10"
            }`}
          >
            {plan.popular ? (
              <span className="absolute -top-3 right-6 rounded-full bg-[#F58220] px-3 py-1 text-xs font-bold text-white">Most popular</span>
            ) : null}
            <h3 className="text-2xl font-extrabold">{plan.name}</h3>
            <p className={`mt-1 text-sm ${plan.popular ? "text-white/75" : "text-[#072B4E]/70"}`}>{plan.tag}</p>
            <p className="mt-5 flex items-baseline gap-2">
              <span className="text-5xl font-extrabold tabular-nums">{inr(threeYear ? plan.threeYear : plan.yearly)}</span>
              <span className={`text-sm ${plan.popular ? "text-white/75" : "text-[#072B4E]/70"}`}>per user / month, excl. GST</span>
            </p>
            <p className={`mt-1 text-xs ${plan.popular ? "text-white/70" : "text-[#072B4E]/60"}`}>
              {threeYear ? `Billed 3-yearly: ${plan.discount} off the yearly price of ${inr(plan.yearly)}` : `Billed yearly. Choose the 3-year term for ${plan.discount} off.`}
            </p>
            <dl className={`mt-6 divide-y text-sm ${plan.popular ? "divide-white/15" : "divide-[#072B4E]/10"}`}>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="opacity-70">Minimum users</dt>
                <dd className="font-semibold">{plan.minUsers}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="opacity-70">3-year discount</dt>
                <dd className="font-semibold">{plan.discount}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="opacity-70">Support</dt>
                <dd className="max-w-[60%] text-right font-semibold">{plan.support}</dd>
              </div>
            </dl>
            <p className="mt-5 flex-1 text-sm leading-relaxed">{plan.pitch}</p>
            <a
              href={TRIAL}
              className={`mt-6 inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-bold transition-colors ${
                plan.popular ? "bg-[#F58220] text-white hover:bg-[#e07412]" : "border border-[#072B4E]/25 text-[#072B4E] hover:bg-[#072B4E] hover:text-white"
              }`}
            >
              Start free trial
            </a>
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-[#072B4E]/75">
        Every plan starts with a 14-day free trial: all features enabled, up to 3 users, no credit card. Prices exclude 18% GST.
      </p>
    </div>
  );
}
