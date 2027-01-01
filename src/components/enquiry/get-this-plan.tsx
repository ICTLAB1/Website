"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { QuickCallbackForm } from "@/components/enquiry/quick-callback-form";

/** The "Get this plan" button that ends a comparison column: it opens the quick enquiry with the plan filled in. */
export function GetThisPlan({ product }: { product: string }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full"
        data-product={product}
      >
        Get this plan
      </Button>
    );
  }
  return (
    <div className="rounded-(--radius-md) border border-line bg-white p-3 text-left">
      <QuickCallbackForm product={product} />
    </div>
  );
}
