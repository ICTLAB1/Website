import { isValidGstin, normaliseGstin } from "@/lib/gstin";

/**
 * Format checks for business tax numbers.
 *
 * A format check proves a number is well-formed, not that it is real or
 * belongs to this company: the second is what staff verify against the
 * relevant registry. These exist to catch typos and obvious junk before a
 * person spends time on them. Where this file does not know a country's format
 * it says so and accepts anything plausible, rather than guessing.
 */

export type TaxIdCheck = { ok: true; known: boolean } | { ok: false; error: string };

const digits = (v: string) => v.replace(/[\s.\-/]/g, "");

/** The Australian Business Number checksum: subtract 1 from the first digit, weight, sum to a multiple of 89. */
function abnValid(abn: string): boolean {
  if (!/^\d{11}$/.test(abn)) return false;
  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  const sum = [...abn].reduce((total, ch, i) => total + (Number(ch) - (i === 0 ? 1 : 0)) * weights[i]!, 0);
  return sum % 89 === 0;
}

const EU_VAT: Record<string, RegExp> = {
  DE: /^DE\d{9}$/, FR: /^FR[A-Z0-9]{2}\d{9}$/, NL: /^NL\d{9}B\d{2}$/, ES: /^ES[A-Z0-9]\d{7}[A-Z0-9]$/, IT: /^IT\d{11}$/,
  IE: /^IE(\d{7}[A-Z]{1,2}|\d[A-Z+*]\d{5}[A-Z])$/, BE: /^BE0?\d{9,10}$/, AT: /^ATU\d{8}$/, PL: /^PL\d{10}$/, SE: /^SE\d{12}$/,
  DK: /^DK\d{8}$/, FI: /^FI\d{8}$/, PT: /^PT\d{9}$/, LU: /^LU\d{8}$/, GR: /^EL\d{9}$/, CZ: /^CZ\d{8,10}$/,
};

export function checkTaxId(country: string, raw: string): TaxIdCheck {
  const value = raw.trim();
  if (!value) return { ok: true, known: false };

  if (country === "IN") {
    return isValidGstin(normaliseGstin(value)) ? { ok: true, known: true } : { ok: false, error: "Enter a valid 15-character GSTIN." };
  }
  const compact = digits(value).toUpperCase();
  switch (country) {
    case "AE": return /^\d{15}$/.test(compact) ? { ok: true, known: true } : { ok: false, error: "A UAE Tax Registration Number is 15 digits." };
    case "SA": return /^3\d{14}$/.test(compact) ? { ok: true, known: true } : { ok: false, error: "A Saudi VAT number is 15 digits starting with 3." };
    case "GB": return /^(GB)?(\d{9}|\d{12}|GD\d{3}|HA\d{3})$/.test(compact) ? { ok: true, known: true } : { ok: false, error: "A UK VAT number is 9 or 12 digits, optionally starting GB." };
    case "US": return /^\d{9}$/.test(compact) ? { ok: true, known: true } : { ok: false, error: "A US EIN is 9 digits (xx-xxxxxxx)." };
    case "CA": return /^\d{9}([A-Z]{2}\d{4})?$/.test(compact) ? { ok: true, known: true } : { ok: false, error: "A Canadian business number is 9 digits, optionally with a program account." };
    case "AU": return abnValid(compact) ? { ok: true, known: true } : { ok: false, error: "That is not a valid Australian Business Number." };
    case "SG": return /^(\d{8,9}[A-Z]|[TSR]\d{2}[A-Z]{2}\d{4}[A-Z])$/.test(compact) ? { ok: true, known: true } : { ok: false, error: "Enter a Singapore UEN or GST registration number." };
    case "NZ": return /^\d{8,9}$/.test(compact) || /^\d{13}$/.test(compact) ? { ok: true, known: true } : { ok: false, error: "Enter your NZBN (13 digits) or GST number (8 or 9 digits)." };
    default: {
      const pattern = EU_VAT[country];
      if (pattern) return pattern.test(compact) ? { ok: true, known: true } : { ok: false, error: "That does not look like a valid VAT number for this country (it should start with the country code)." };
      return /^[A-Za-z0-9][A-Za-z0-9 .\-/]{3,38}$/.test(value) ? { ok: true, known: false } : { ok: false, error: "Enter the number as it appears on your registration certificate." };
    }
  }
}
