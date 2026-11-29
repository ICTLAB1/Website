import type { ResellerKycKind } from "@prisma/client";

/**
 * Countries a reseller can be in, and what each one changes.
 *
 * Three things depend on the country and nothing else does: what the tax ID is
 * called (and whether it is validated as an Indian GSTIN), which supporting
 * documents are required, and the currency and tax treatment the account
 * starts with. Everything else about onboarding is the same everywhere.
 *
 * The starting currency and tax mode are suggestions that staff confirm at
 * approval. A currency can only be offered if an administrator has set a rate
 * for it (see lib/currency.ts), so this list never promises one.
 */

export type Country = { code: string; name: string; dial: string };

export const COUNTRIES: readonly Country[] = [
  { code: "IN", name: "India", dial: "+91" },
  { code: "AE", name: "United Arab Emirates", dial: "+971" },
  { code: "SA", name: "Saudi Arabia", dial: "+966" },
  { code: "QA", name: "Qatar", dial: "+974" },
  { code: "KW", name: "Kuwait", dial: "+965" },
  { code: "BH", name: "Bahrain", dial: "+973" },
  { code: "OM", name: "Oman", dial: "+968" },
  { code: "US", name: "United States", dial: "+1" },
  { code: "CA", name: "Canada", dial: "+1" },
  { code: "GB", name: "United Kingdom", dial: "+44" },
  { code: "IE", name: "Ireland", dial: "+353" },
  { code: "DE", name: "Germany", dial: "+49" },
  { code: "FR", name: "France", dial: "+33" },
  { code: "NL", name: "Netherlands", dial: "+31" },
  { code: "ES", name: "Spain", dial: "+34" },
  { code: "IT", name: "Italy", dial: "+39" },
  { code: "SG", name: "Singapore", dial: "+65" },
  { code: "MY", name: "Malaysia", dial: "+60" },
  { code: "ID", name: "Indonesia", dial: "+62" },
  { code: "TH", name: "Thailand", dial: "+66" },
  { code: "PH", name: "Philippines", dial: "+63" },
  { code: "VN", name: "Vietnam", dial: "+84" },
  { code: "AU", name: "Australia", dial: "+61" },
  { code: "NZ", name: "New Zealand", dial: "+64" },
  { code: "LK", name: "Sri Lanka", dial: "+94" },
  { code: "BD", name: "Bangladesh", dial: "+880" },
  { code: "NP", name: "Nepal", dial: "+977" },
  { code: "PK", name: "Pakistan", dial: "+92" },
  { code: "ZA", name: "South Africa", dial: "+27" },
  { code: "NG", name: "Nigeria", dial: "+234" },
  { code: "KE", name: "Kenya", dial: "+254" },
  { code: "EG", name: "Egypt", dial: "+20" },
  { code: "MU", name: "Mauritius", dial: "+230" },
  { code: "OTHER", name: "Another country", dial: "" },
];

const GULF = new Set(["AE", "SA", "QA", "KW", "BH", "OM"]);

export function countryName(code: string | null | undefined): string {
  return COUNTRIES.find((c) => c.code === code)?.name ?? (code || "India");
}

export const isIndia = (code: string | null | undefined) => !code || code === "IN";

/** What the registered tax number is called locally. */
export function taxIdLabel(code: string | null | undefined): string {
  switch (code) {
    case "IN": return "GSTIN";
    case "AE": return "Tax Registration Number (TRN)";
    case "SA": return "VAT registration number";
    case "GB": case "IE": case "DE": case "FR": case "NL": case "ES": case "IT": return "VAT number";
    case "US": return "EIN / tax ID";
    case "CA": return "Business number (BN)";
    case "SG": return "GST registration / UEN";
    case "AU": return "ABN";
    case "NZ": return "NZBN / GST number";
    default: return "Tax or VAT registration number";
  }
}

export function registrationLabel(code: string | null | undefined): string {
  return code === "IN" ? "CIN / registration number" : code === "AE" ? "Trade licence number" : "Company registration number";
}

/** Suggested billing currency. Staff confirm; it must also have a rate set to be usable. */
export function suggestedCurrency(code: string | null | undefined): "INR" | "AED" | "USD" {
  if (isIndia(code)) return "INR";
  if (code && GULF.has(code)) return "AED";
  return "USD";
}

export function suggestedTaxMode(code: string | null | undefined): "INDIAN_GST" | "ZERO_RATED" {
  return isIndia(code) ? "INDIAN_GST" : "ZERO_RATED";
}

export const KYC_LABEL_ALL: Record<ResellerKycKind, string> = {
  GST_CERTIFICATE: "GST registration certificate",
  PAN: "PAN card",
  INCORPORATION: "Certificate of incorporation, trade licence or company registration",
  CANCELLED_CHEQUE: "Cancelled cheque",
  MICROSOFT_PARTNER: "Microsoft partner certificate",
  OTHER: "Other",
  TAX_REGISTRATION: "Tax or VAT registration certificate",
  ADDRESS_PROOF: "Proof of registered address",
  SIGNATORY_ID: "Authorised signatory's ID",
  BANK_LETTER: "Bank letter or account confirmation",
};

/** Documents without which an application cannot be submitted. */
export function requiredDocuments(code: string | null | undefined, hasTaxId: boolean): ResellerKycKind[] {
  if (isIndia(code)) return ["GST_CERTIFICATE", "PAN"];
  return ["INCORPORATION", "SIGNATORY_ID", ...(hasTaxId ? (["TAX_REGISTRATION"] as ResellerKycKind[]) : [])];
}

/** Which document kinds are offered in the upload list for a country. */
export function offeredDocuments(code: string | null | undefined): ResellerKycKind[] {
  return isIndia(code)
    ? ["GST_CERTIFICATE", "PAN", "INCORPORATION", "CANCELLED_CHEQUE", "MICROSOFT_PARTNER", "OTHER"]
    : ["INCORPORATION", "TAX_REGISTRATION", "SIGNATORY_ID", "ADDRESS_PROOF", "BANK_LETTER", "MICROSOFT_PARTNER", "OTHER"];
}

export const TURNOVER_BANDS = ["Under 1 million USD a year", "1 to 5 million USD", "5 to 20 million USD", "Over 20 million USD", "Prefer not to say"] as const;
export const ENTITY_TYPES = ["Private limited company", "Public limited company", "LLP or partnership", "Limited liability company (LLC / FZ-LLC)", "Sole proprietorship", "Other"] as const;
export const PAYMENT_TERMS = ["Advance payment", "Net 15", "Net 30", "Net 45"] as const;
export const HEARD_FROM = ["Search", "Referral", "Microsoft", "A TechZoid representative", "Event", "Other"] as const;
