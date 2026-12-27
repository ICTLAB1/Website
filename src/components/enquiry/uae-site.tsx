"use client";

import { createContext, useContext, type ReactNode } from "react";

import { Field, Select } from "@/components/ui/form";
import { UAE_ENQUIRY_COUNTRIES } from "@/lib/region";

const UaeSiteContext = createContext(false);

/**
 * Set once by the root layout from the request's host, so the server render and the browser agree and the
 * UAE site's markup never contains the Indian-only fields, even before any script runs.
 */
export function UaeSiteProvider({ uae, children }: { uae: boolean; children: ReactNode }) {
  return <UaeSiteContext.Provider value={uae}>{children}</UaeSiteContext.Provider>;
}

/** True on the UAE site. */
export function useIsUaeSite(): boolean {
  return useContext(UaeSiteContext);
}

/** The required country question the UAE site adds to every enquiry form. */
export function UaeCountryField() {
  const uae = useIsUaeSite();
  if (!uae) return null;
  return (
    <Field label="Country" name="uaeCountry" required>
      <Select name="uaeCountry" required defaultValue="">
        <option value="" disabled>
          Select your country
        </option>
        {UAE_ENQUIRY_COUNTRIES.map((country) => (
          <option key={country} value={country}>
            {country}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** Content that exists only for Indian buyers (a GSTIN box, say); the UAE site leaves it out. */
export function IndiaOnly({ children }: { children: ReactNode }) {
  return useIsUaeSite() ? null : <>{children}</>;
}
