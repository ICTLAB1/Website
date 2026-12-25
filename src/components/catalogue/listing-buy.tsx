"use client";

import Link from "next/link";
import { useState } from "react";
import { useBasket, type BasketLine } from "@/components/enquiry/basket-provider";
import { useToast } from "@/components/ui/toast";
import { ApproxPriceMarker } from "@/components/pricing/price-disclaimer";

/**
 * The buying row of a catalogue card: how many, which term, the price for that
 * choice, and a button that adds it to the enquiry basket.
 *
 * Everything shown is formatted on the server and handed in as text, so the
 * currency, GST wording and "/user/year (≈ ₹X/month)" format are the same ones the
 * rest of the site uses. Nothing is ordered or charged here: the basket is an
 * enquiry, and only SKU and quantity ever reach the server.
 */
export type ListingOption = {
  sku: string;
  variantName: string;
  /** Option text: the term, e.g. "1 year". The price for it shows below. */
  label: string;
  /** The price line for this option: bold amount, then the rest. */
  amount: string;
  rest: string;
  unitPriceMinor: number | null;
  currency: string;
};

export function ListingBuy({
  productSlug,
  productName,
  brandName,
  options,
  overseasBuy = false,
}: {
  productSlug: string;
  productName: string;
  brandName: string;
  options: ListingOption[];
  /** Offer card checkout for buyers outside India (decided on the server). */
  overseasBuy?: boolean;
}) {
  const { add } = useBasket();
  const { push } = useToast();
  const [sku, setSku] = useState(options[0]!.sku);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const option = options.find((o) => o.sku === sku) ?? options[0]!;
  const id = `qty-${productSlug}`;

  const clamp = (n: number) => Math.min(9999, Math.max(1, Math.floor(Number.isFinite(n) ? n : 1)));

  function onAdd() {
    const line: Omit<BasketLine, "quantity"> = {
      sku: option.sku,
      productSlug,
      productName,
      brandName,
      variantName: option.variantName,
      unitPriceMinor: option.unitPriceMinor,
      currency: option.currency,
    };
    add(line, quantity);
    setAdded(true);
    push(`${productName} added to your enquiry${quantity > 1 ? ` (${quantity})` : ""}.`, "success");
    setTimeout(() => setAdded(false), 2200);
  }

  return (
    <div className="mt-auto pt-5">
      <div className="grid grid-cols-[auto_1fr] gap-3">
        <div>
          <label htmlFor={id} className="block text-label text-ink-500">
            Qty
          </label>
          <div className="mt-1 flex h-10 items-center rounded-(--radius-md) border border-line-strong">
            <button
              type="button"
              aria-label="Fewer"
              onClick={() => setQuantity((q) => clamp(q - 1))}
              className="h-full w-9 text-lg text-graphite-900 hover:bg-graphite-50"
            >
              −
            </button>
            <input
              id={id}
              inputMode="numeric"
              value={quantity}
              onChange={(e) => setQuantity(clamp(Number(e.target.value.replace(/\D/g, "")) || 1))}
              className="h-full w-12 border-x border-line bg-white text-center text-meta"
            />
            <button
              type="button"
              aria-label="More"
              onClick={() => setQuantity((q) => clamp(q + 1))}
              className="h-full w-9 text-lg text-graphite-900 hover:bg-graphite-50"
            >
              +
            </button>
          </div>
        </div>
        <div className="min-w-0">
          <label htmlFor={`term-${productSlug}`} className="block text-label text-ink-500">
            Term / Frequency
          </label>
          <select
            id={`term-${productSlug}`}
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="mt-1 h-10 w-full min-w-0 rounded-(--radius-md) border border-line-strong bg-white px-2 text-meta text-graphite-900"
          >
            {options.map((o) => (
              <option key={o.sku} value={o.sku}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <p className="text-graphite-900">
            <span className="text-subsection font-semibold">{option.amount}</span>{" "}
            <span className="text-meta font-medium">{option.rest.split(" (")[0]}</span>
            {option.rest.includes(" (") ? (
              <span className="block text-meta font-medium">{`(${option.rest.split(" (").slice(1).join(" (")}`}</span>
            ) : null}
          </p>
          <p className="text-label text-ink-500">
            <ApproxPriceMarker />
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex h-10 items-center justify-center rounded-(--radius-md) border border-accent-700 px-4 text-meta font-medium text-accent-700 hover:bg-accent-50"
        >
          {added ? "Added ✓" : "Add to enquiry"}
        </button>
      </div>
      {overseasBuy ? (
        <Link
          href={`/buy/international?sku=${encodeURIComponent(option.sku)}${quantity > 1 ? `&qty=${quantity}` : ""}`}
          rel="nofollow"
          prefetch={false}
          className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-(--radius-md) bg-accent-700 px-4 text-meta font-medium text-white hover:bg-accent-800"
        >
          Buy online by card
        </Link>
      ) : null}
    </div>
  );
}
