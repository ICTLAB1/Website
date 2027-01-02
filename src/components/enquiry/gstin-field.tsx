"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";

import { checkGstin } from "@/app/gstin/actions";
import { Field, Input } from "@/components/ui/form";
import { offlineGstinCheck } from "@/lib/gstin";
import type { GstinCheck } from "@/lib/gstin-check";

/**
 * A GSTIN box that checks itself and fills in the rest.
 *
 * Instantly, in the browser: the state (first two digits), the PAN (characters 3 to 12) and the
 * check character, so a mistyped number is caught before anything is sent.
 *
 * Then, once the number is complete and passes that, one call to our own server (never to the GST
 * system from the browser) for the registered names, address, pincode, state and whether the
 * registration is active or cancelled. Answers are kept for 30 days server-side.
 *
 * What comes back is a suggestion. The organisation and city boxes on the form are filled only if
 * they are empty (or still hold what we filled last time), and the registered details are shown in
 * boxes the person can correct. They are sent with the form as `gstinTradeName`, `gstinAddress`,
 * `gstinPincode` and `gstinState`. Nothing here ever stops the form being sent.
 */

type Details = {
  tradeName: string;
  address: string;
  pincode: string;
  state: string;
};
const NO_DETAILS: Details = {
  tradeName: "",
  address: "",
  pincode: "",
  state: "",
};

/** Sets a form control's value the way typing would, so controlled React forms notice it. */
function setControl(form: HTMLFormElement, name: string, value: string) {
  const control = form.elements.namedItem(name);
  if (!(control instanceof HTMLInputElement)) return;
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  setter?.call(control, value);
  control.dispatchEvent(new Event("input", { bubbles: true }));
}

export function GstinField({
  label = "GSTIN",
  hint = "It goes on the quotation if you give one. We can fill in the company details from it.",
  defaultValue = "",
  required = false,
  onChange,
  nameField = "companyName",
  cityField = "city",
  showDetails: showDetailBoxes = true,
}: {
  label?: string;
  hint?: string;
  defaultValue?: string;
  required?: boolean;
  /** For a form that keeps its own copy of every value. */
  onChange?: (value: string) => void;
  /** The form box that takes the registered legal name (when empty). */
  nameField?: string;
  /** The form box that takes the city, or null for a form without one. */
  cityField?: string | null;
  /** False for a form that has nowhere to keep the registered details. */
  showDetails?: boolean;
}) {
  const [value, setValue] = useState(defaultValue.toUpperCase());
  const [check, setCheck] = useState<GstinCheck>({ kind: "idle" });
  const [details, setDetails] = useState<Details>(NO_DETAILS);
  const [pending, startTransition] = useTransition();
  const wrapper = useRef<HTMLDivElement>(null);
  const filled = useRef<Record<string, string>>({});
  const lastAsked = useRef("");
  const statusId = useId();

  const offline = offlineGstinCheck(value);

  useEffect(() => {
    if (offline.status !== "ok") {
      lastAsked.current = "";
      return;
    }
    if (lastAsked.current === offline.gstin) return;
    lastAsked.current = offline.gstin;
    const asked = offline.gstin;
    startTransition(async () => {
      let answer: GstinCheck;
      try {
        answer = await checkGstin(asked);
      } catch {
        answer = { kind: "idle" };
      }
      // The person has moved on to a different number while this was running.
      if (lastAsked.current !== asked) return;
      setCheck(answer);
      if (answer.kind !== "found") return;

      setDetails({
        tradeName: answer.fields.tradeName ?? "",
        address: answer.fields.address ?? "",
        pincode: answer.fields.pincode ?? "",
        state: answer.fields.state ?? "",
      });

      const form = wrapper.current?.closest("form");
      if (!form) return;
      for (const [name, suggestion] of [
        [nameField, answer.fields.legalName],
        [cityField, answer.fields.city],
      ] as const) {
        if (!name) continue;
        if (!suggestion) continue;
        const control = form.elements.namedItem(name);
        if (!(control instanceof HTMLInputElement)) continue;
        // Never overwrite something the person typed.
        if (control.value === "" || control.value === filled.current[name]) {
          setControl(form, name, suggestion);
          filled.current[name] = suggestion;
        }
      }
    });
  }, [offline.status, offline.status === "ok" ? offline.gstin : ""]); // eslint-disable-line react-hooks/exhaustive-deps

  const problem =
    offline.status === "shape"
      ? "That is not a GSTIN. It is 15 characters, for example 07AAAAA0000A1Z5."
      : offline.status === "checksum"
        ? "That GSTIN does not pass its own check. One character is probably mistyped — please check it."
        : check.kind === "invalid" || check.kind === "not_found"
          ? check.message
          : null;

  const showDetails =
    showDetailBoxes && offline.status === "ok" && check.kind === "found";
  const cancelled =
    check.kind === "found" && check.gstStatus !== "active" && check.message;

  return (
    <div ref={wrapper} className="flex flex-col gap-3">
      <Field label={label} name="gstin" hint={hint} required={required}>
        <Input
          name="gstin"
          maxLength={15}
          className="uppercase"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={value}
          aria-describedby={statusId}
          onChange={(event) => {
            const next = event.target.value.toUpperCase().replace(/\s+/g, "");
            setValue(next);
            if (next.length < 15) {
              setCheck({ kind: "idle" });
              setDetails(NO_DETAILS);
            }
            onChange?.(next);
          }}
        />
      </Field>

      <div
        id={statusId}
        role="status"
        aria-live="polite"
        className="text-[13.5px] leading-relaxed"
      >
        {problem ? (
          <p className="font-medium text-danger-700">{problem}</p>
        ) : null}
        {cancelled ? (
          <p className="font-medium text-danger-700">
            {check.kind === "found" ? check.message : null}
          </p>
        ) : null}
        {offline.status === "ok" && !problem && !cancelled ? (
          <p className="text-ink-600">
            {pending ? "Checking with the GST system… " : null}
            {offline.stateName ? `State: ${offline.stateName}. ` : null}
            {offline.pan ? `PAN: ${offline.pan}. ` : null}
            {check.kind === "found" && check.gstStatus === "active" ? (
              <span className="font-medium text-success-700">
                Registration active.
              </span>
            ) : null}
            {check.kind === "unavailable" ? check.message : null}
            {check.kind === "found" && check.message ? check.message : null}
          </p>
        ) : null}
      </div>

      {showDetails ? (
        <fieldset className="grid gap-3 rounded-(--radius-md) border border-line bg-surface-50 p-4 sm:grid-cols-2">
          <legend className="px-1 text-[13.5px] font-medium text-ink-700">
            Registered details from the GST system — correct anything that is
            wrong
          </legend>
          <Field label="Trade name" name="gstinTradeName">
            <Input
              name="gstinTradeName"
              maxLength={160}
              value={details.tradeName}
              onChange={(event) =>
                setDetails({ ...details, tradeName: event.target.value })
              }
            />
          </Field>
          <Field label="State" name="gstinState">
            <Input
              name="gstinState"
              maxLength={80}
              value={details.state}
              onChange={(event) =>
                setDetails({ ...details, state: event.target.value })
              }
            />
          </Field>
          <Field
            label="Registered address"
            name="gstinAddress"
            className="sm:col-span-2"
          >
            <Input
              name="gstinAddress"
              maxLength={300}
              value={details.address}
              onChange={(event) =>
                setDetails({ ...details, address: event.target.value })
              }
            />
          </Field>
          <Field label="Pincode" name="gstinPincode">
            <Input
              name="gstinPincode"
              inputMode="numeric"
              maxLength={6}
              value={details.pincode}
              onChange={(event) =>
                setDetails({
                  ...details,
                  pincode: event.target.value.replace(/\D/g, ""),
                })
              }
            />
          </Field>
        </fieldset>
      ) : null}
    </div>
  );
}
