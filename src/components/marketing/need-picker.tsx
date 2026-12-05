"use client";

import { useId, useState } from "react";

import { QuoteJumpLink } from "@/components/pricing/quote-jump-link";
import { pick, type PickerConfig } from "@/lib/pickers";

export type PickerResult = {
  name: string;
  blurb: string;
  /** Already formatted on the server from the catalogue, or a words fallback. */
  priceText: string;
};

/**
 * A short set of questions that ends in one recommendation and a quote button.
 *
 * Plain radios in a form-less fieldset, so it works with the keyboard and a
 * screen reader without any extra machinery. Nothing here is sent anywhere: the
 * answers stay in the page, and the only thing that leaves it is the visitor
 * pressing the quote button, which goes to the page's own quote form with the
 * recommended product already chosen.
 */
export function NeedPicker({
  heading,
  intro,
  config,
  results,
  contained = true,
}: {
  /** False where the caller is already inside the page container. */
  contained?: boolean;
  heading: string;
  intro: string;
  config: PickerConfig;
  results: Record<string, PickerResult>;
}) {
  const groupId = useId();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const resultId = pick(config, answers);
  const result = resultId ? results[resultId] : null;

  return (
    <section aria-labelledby={`${groupId}-h`} className={contained ? "container-page py-8 lg:py-10" : "mt-12"}>
      <div className="rounded-(--radius-lg) border border-line bg-surface-muted p-5 sm:p-8">
        <h2 id={`${groupId}-h`} className="text-section">
          {heading}
        </h2>
        <p className="mt-2 max-w-2xl text-[16.5px] leading-relaxed text-ink-600">{intro}</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <div className="space-y-5">
            {config.questions.map((question, index) => (
              <fieldset key={question.id} className="min-w-0">
                <legend className="text-[16.5px] font-medium text-graphite-900">
                  {index + 1}. {question.label}
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {question.options.map((option) => {
                    const inputId = `${groupId}-${question.id}-${option.value}`;
                    const checked = answers[question.id] === option.value;
                    return (
                      <label
                        key={option.value}
                        htmlFor={inputId}
                        className={`cursor-pointer rounded-(--radius-md) border px-4 py-2 text-[16px] font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-700 ${
                          checked ? "border-accent-700 bg-accent-700 text-white" : "border-line bg-white text-ink-700 hover:border-accent-700"
                        }`}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`${groupId}-${question.id}`}
                          value={option.value}
                          checked={checked}
                          onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.value }))}
                          className="sr-only"
                        />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div aria-live="polite" className="rounded-(--radius-md) border border-line bg-white p-5">
            {result ? (
              <>
                <p className="text-label font-semibold uppercase tracking-[0.12em] text-ink-500">We suggest</p>
                <p className="mt-1 text-[1.25rem] font-bold text-graphite-900">{result.name}</p>
                <p className="mt-1 text-[16.5px] text-ink-700">{result.priceText}</p>
                <p className="mt-3 text-[16.5px] leading-relaxed text-ink-600">{result.blurb}</p>
                <div className="mt-4">
                  <QuoteJumpLink product={result.name}>Get a quote for {result.name}</QuoteJumpLink>
                </div>
              </>
            ) : (
              <p className="text-[16.5px] leading-relaxed text-ink-600">
                Answer the questions and your recommended option appears here.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
