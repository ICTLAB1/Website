"use client";

import { useEffect, useRef, useState } from "react";

import { GstinField } from "@/components/enquiry/gstin-field";
import { Field, Input } from "@/components/ui/form";

/**
 * The tax ID box on the partner portal's "Add a customer" form.
 *
 * For an Indian customer it is the checking GSTIN box, which fills the business name from the GST
 * registry when that is still empty. For any other country it stays the plain box it always was, since
 * VAT and other tax numbers have no lookup here. It follows the form's Country menu.
 */
export function CustomerTaxId({ defaultCountry }: { defaultCountry: string }) {
  const [country, setCountry] = useState(defaultCountry);
  const anchor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const form = anchor.current?.closest("form");
    const menu = form?.elements.namedItem("country");
    if (!(menu instanceof HTMLSelectElement)) return;
    const sync = () => setCountry(menu.value);
    sync();
    menu.addEventListener("change", sync);
    return () => menu.removeEventListener("change", sync);
  }, []);

  return (
    <div ref={anchor}>
      {country === "IN" ? (
        <GstinField
          label="GSTIN"
          hint="We check it and fill in the business name from the GST registry if it is empty."
          nameField="name"
          cityField={null}
          showDetails={false}
        />
      ) : (
        <Field label="Tax ID (VAT or tax number)" name="gstin">
          <Input name="gstin" maxLength={40} />
        </Field>
      )}
    </div>
  );
}
