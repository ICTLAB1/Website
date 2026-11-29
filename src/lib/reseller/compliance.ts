import { domainMismatch, emailDomain, officialEmailVerdict } from "@/lib/reseller/email-policy";
import { isIndia } from "@/lib/reseller/countries";

/**
 * Compliance rules for reseller onboarding.
 *
 * What this file is, and is not. It applies a country policy, scores an
 * application's risk from facts the applicant gave, and defines the checklist
 * staff must complete before approving. It does not screen names against
 * sanctions lists, call a registry or verify a tax number: no such service is
 * connected, and pretending otherwise would be the worst outcome here. Those
 * checks are done by a person, recorded item by item on the checklist, and
 * approval is blocked until they are.
 *
 * The country lists below are general knowledge, not a live feed. Sanctions and
 * FATF lists change. They need review by whoever is responsible for
 * compliance at TechZoid, and by counsel, before this goes live, and again
 * whenever the lists move. Change them here, in one place.
 */

/** Applications from these countries are not accepted. Comprehensive country-wide sanctions. */
export const BLOCKED_COUNTRIES: readonly string[] = ["CU", "IR", "KP", "SY"];

/**
 * Applications are accepted but rated high risk and need a director's sign-off.
 * Sanctions programmes, conflict, or strategic AML deficiencies. Russia and
 * Belarus are here because Microsoft restricts sales there: confirm with
 * Microsoft before approving anything.
 */
export const HIGH_RISK_COUNTRIES: readonly string[] = ["RU", "BY", "MM", "AF", "VE", "YE", "SD", "SS", "LY", "SO", "IQ", "LB", "ZW", "CD", "CF", "ML", "NI", "HT", "KP"];

export const isBlockedCountry = (code: string | null | undefined) => BLOCKED_COUNTRIES.includes(code ?? "");
export const isHighRiskCountry = (code: string | null | undefined) => HIGH_RISK_COUNTRIES.includes(code ?? "");

export type Owner = { name: string; country: string; percent: number; role?: string };
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "BLOCKED";
export type Risk = { level: RiskLevel; score: number; reasons: string[] };

export type RiskFacts = {
  country: string;
  entityType?: string | null;
  website?: string | null;
  contactEmail?: string | null;
  yearsInBusiness?: number | null;
  billingCurrency: string;
  requestedCreditMinor?: number | null;
  owners: Owner[];
  noOwnerOver25?: boolean | null;
  pepDeclared?: boolean | null;
  mpnId?: string | null;
};

/** Credit above which a request is a reason to look harder, in whole units of each billing currency. */
const CREDIT_THRESHOLD: Record<string, number> = { INR: 5_000_000, USD: 60_000, AED: 220_000 };

export function assessRisk(f: RiskFacts): Risk {
  const reasons: string[] = [];
  let score = 0;
  const add = (points: number, reason: string) => { score += points; reasons.push(reason); };

  if (isBlockedCountry(f.country)) return { level: "BLOCKED", score: 99, reasons: ["Applications from this country cannot be accepted."] };
  if (isHighRiskCountry(f.country)) add(4, "Registered in a high-risk jurisdiction.");
  const ownerHigh = f.owners.filter((o) => isHighRiskCountry(o.country) || isBlockedCountry(o.country));
  if (ownerHigh.some((o) => isBlockedCountry(o.country))) add(4, "An owner is connected to a comprehensively sanctioned country.");
  else if (ownerHigh.length > 0) add(3, "An owner is connected to a high-risk jurisdiction.");
  if (f.pepDeclared) add(3, "A politically exposed person is involved.");
  if (/sole/i.test(f.entityType ?? "")) add(1, "Sole proprietorship: no separate legal entity.");
  if (!f.website) add(1, "No website given.");
  else if (domainMismatch(f.contactEmail, f.website)) add(1, `Official email domain (${emailDomain(f.contactEmail)}) does not match the website.`);
  if (f.yearsInBusiness != null && f.yearsInBusiness < 1) add(1, "Less than a year in business.");
  const threshold = CREDIT_THRESHOLD[f.billingCurrency] ?? CREDIT_THRESHOLD.USD!;
  if ((f.requestedCreditMinor ?? 0) / 100 >= threshold) add(1, "Requested credit is large.");
  const declared = f.owners.reduce((sum, o) => sum + (o.percent || 0), 0);
  if (!f.noOwnerOver25 && declared > 0 && declared < 50) add(1, "Less than half of the ownership is accounted for.");
  if (f.contactEmail && !officialEmailVerdict(f.contactEmail).ok) add(3, "Official email is a personal or temporary address.");

  const level: RiskLevel = score >= 4 ? "HIGH" : score >= 2 ? "MEDIUM" : "LOW";
  return { level, score, reasons };
}

/* ───────────────────────── the checklist ───────────────────────── */

export type CheckItem = { key: string; label: string; help: string; required: boolean };

const REGISTRY_HELP: Record<string, string> = {
  IN: "Verify the CIN or LLPIN on the Ministry of Corporate Affairs (MCA) portal, or the firm on the relevant state registry.",
  AE: "Verify the trade licence with the issuing licensing authority (Department of Economy and Tourism, a free-zone authority or the Ministry of Economy).",
  GB: "Search Companies House for the company number, status, directors and persons with significant control.",
  US: "Search the Secretary of State business registry for the state of formation and confirm good standing.",
  SG: "Search ACRA (BizFile) for the UEN and entity status.",
  AU: "Search ASIC and the ABN Lookup for the entity and its status.",
  CA: "Search the federal (Corporations Canada) or provincial corporate registry.",
  DE: "Search the Handelsregister (Unternehmensregister).",
};

const TAX_HELP: Record<string, string> = {
  IN: "Verify the GSTIN on the GST portal (status active, legal name and address match). The site's GSTIN lookup can help.",
  GB: "Check the VAT number with HMRC's VAT checker.",
  AU: "Confirm the ABN and GST status on ABN Lookup.",
};

/**
 * What staff must do before approving, for this applicant.
 *
 * Every item has to be PASSED (or marked not applicable with a note saying why)
 * before an application can be approved; a FAILED one stops it. The set grows
 * with risk: a high-risk applicant also needs a bank check and a director's
 * sign-off.
 */
export function checklistFor(country: string, level: RiskLevel): CheckItem[] {
  const india = isIndia(country);
  const items: CheckItem[] = [
    { key: "SANCTIONS", label: "Sanctions screening", required: true, help: "Screen the company, the authorised signatory and every owner against the OFAC SDN, UN Security Council, EU and UK OFSI consolidated lists. Record the date and the lists used. No automated screening is connected." },
    { key: "PEP_MEDIA", label: "PEP and adverse media check", required: true, help: "Search for politically exposed persons among owners and directors, and for adverse news about the company or its principals." },
    { key: "REGISTRY", label: india ? "Company registry (MCA)" : "Company registry", required: true, help: REGISTRY_HELP[country] ?? "Verify the company exists, is in good standing and is registered at the address given, using the official registry for its country." },
    { key: "TAX_ID", label: india ? "GSTIN and PAN verified" : "Tax number verified", required: true, help: TAX_HELP[country] ?? "Verify the tax or VAT number with the issuing tax authority (for EU VAT numbers, the VIES service)." },
    { key: "OWNERS", label: "Beneficial owners reviewed", required: true, help: "Confirm the declared owners and controllers against the registry or supporting documents, and that ownership is accounted for." },
    { key: "EMAIL_DOMAIN", label: "Email domain belongs to the company", required: true, help: "The verified official email's domain should be the company's own. Check the website and domain registration if they differ." },
    { key: "DOCUMENTS", label: "Documents reviewed", required: true, help: "Open every uploaded document and mark it as checked on this page. Confirm names, numbers and dates match the application." },
    { key: "REFERENCES", label: "Trade references contacted", required: true, help: "Contact at least one reference and record what they said." },
  ];
  if (level === "HIGH") {
    items.push(
      { key: "BANK", label: "Bank details verified", required: true, help: "Verify the company's bank account (bank letter or cancelled cheque) in the company's name." },
      { key: "DIRECTOR", label: "Director sign-off", required: true, help: "A director reviews the risk reasons and the checks and records approval for a high-risk applicant." },
      { key: "MICROSOFT", label: "Microsoft permits the sale", required: true, help: "Confirm with Microsoft that this country and customer base can be served under TechZoid's agreement." },
    );
  } else if (!india) {
    items.push({ key: "MICROSOFT", label: "Microsoft permits the sale", required: true, help: "Confirm with Microsoft that selling into this country is allowed under TechZoid's agreement." });
  }
  return items;
}

export type CheckRecord = { key: string; status: "PENDING" | "PASSED" | "FAILED" | "NOT_APPLICABLE"; note?: string | null };

/** What stands between this applicant and approval. Empty means they may be approved. */
export function approvalBlockers(items: CheckItem[], records: CheckRecord[], risk: Risk): string[] {
  const blockers: string[] = [];
  if (risk.level === "BLOCKED") return ["Applications from this country cannot be accepted."];
  const byKey = new Map(records.map((r) => [r.key, r]));
  for (const item of items) {
    const record = byKey.get(item.key);
    if (record?.status === "FAILED") blockers.push(`${item.label}: failed.`);
    else if (!record || record.status === "PENDING") blockers.push(`${item.label}: not done yet.`);
    else if (record.status === "NOT_APPLICABLE" && !record.note?.trim()) blockers.push(`${item.label}: say why it does not apply.`);
  }
  return blockers;
}
