import { z } from "zod";

/**
 * The international landing page's quote form: what it asks, and the checks the
 * server makes on the answers.
 *
 * Plain data and one schema, so the page, the form, the server action and the
 * tests read the same lists. The form posts through the same server action as
 * every other requirement form (see `app/requirement/actions.ts`), so a lead
 * from here has the same reference, the same notification to sales, the same
 * acknowledgement and the same conversion event as any other; this file only
 * describes the extra answers and how they are written down.
 */

/**
 * The countries the Google Ads campaign targets, for the "Country" menu.
 *
 * 37 of them, grouped as the page groups them, exactly as the business supplied them.
 * If the campaign's targeting changes, change it here and nowhere else.
 */
export const GLOBAL_COUNTRY_GROUPS: ReadonlyArray<{ label: string; countries: readonly string[] }> = [
  { label: "GCC", countries: ["United Arab Emirates", "Saudi Arabia", "Qatar", "Oman", "Kuwait", "Bahrain"] },
  {
    label: "Africa",
    countries: [
      "Nigeria",
      "Kenya",
      "South Africa",
      "Ghana",
      "Egypt",
      "Tanzania",
      "Uganda",
      "Rwanda",
      "Ethiopia",
      "Morocco",
      "Zambia",
      "Botswana",
      "Mauritius",
    ],
  },
  {
    label: "UK and Europe",
    countries: [
      "United Kingdom",
      "Ireland",
      "Germany",
      "France",
      "Netherlands",
      "Belgium",
      "Spain",
      "Italy",
      "Sweden",
      "Norway",
      "Denmark",
      "Finland",
      "Switzerland",
      "Austria",
      "Poland",
    ],
  },
  { label: "North America and Australia", countries: ["United States", "Canada", "Australia"] },
];

export const GLOBAL_OTHER_COUNTRY = "Other";

export const GLOBAL_COUNTRIES: readonly string[] = [
  ...GLOBAL_COUNTRY_GROUPS.flatMap((group) => group.countries),
  GLOBAL_OTHER_COUNTRY,
];

export const GLOBAL_CUSTOMER_TYPES = [
  { value: "End customer", label: "End customer" },
  { value: "Reseller or IT partner", label: "Reseller or IT partner" },
] as const;

/** Value the "Become a partner" button pre-selects. */
export const RESELLER_TYPE = "Reseller or IT partner";

export const GLOBAL_PRODUCTS = ["Microsoft", "Adobe", "Autodesk", "Other"] as const;

export const GLOBAL_USER_BANDS = ["1–4", "5–20", "21–100", "100+"] as const;

export const GLOBAL_CURRENCIES = ["USD", "AED", "Other"] as const;

/** The event a "Become a partner" button sends to the form, to pre-select the customer type. */
export const GLOBAL_CUSTOMER_TYPE_EVENT = "techzoid:global-customer-type";

/** Free text from the form, with control characters and newlines flattened. */
const clean = (max: number) =>
  z
    .string()
    .transform((value) => value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max));

export const globalLeadSchema = z.object({
  country: z.enum(GLOBAL_COUNTRIES as [string, ...string[]], { message: "Choose your country." }),
  customerType: z.enum(["End customer", "Reseller or IT partner"], { message: "Tell us who you are." }),
  products: z
    .array(z.enum(GLOBAL_PRODUCTS))
    .min(1, "Choose at least one.")
    .transform((products) => [...new Set(products)]),
  users: z.enum(GLOBAL_USER_BANDS, { message: "Choose a number of users." }),
  currency: z.enum(GLOBAL_CURRENCIES).default("USD"),
  message: clean(1500).optional(),
});

export type GlobalLead = z.infer<typeof globalLeadSchema>;

/** A phone number must carry its country code: "+971 50 123 4567", or "00971 …". */
export function hasCountryCode(phone: string): boolean {
  return /^(\+|00)\s*\d/.test(phone.trim());
}

/** What the form posted, read into the shape `globalLeadSchema` checks. */
export function readGlobalLead(formData: FormData): unknown {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  return {
    country: text("country"),
    customerType: text("customerType"),
    products: formData.getAll("products").map((value) => String(value)),
    users: text("users"),
    currency: text("currency") || undefined,
    message: text("message") || undefined,
  };
}

/** The lines a requirement carries for this lead: one per product family asked about. */
export function globalLines(lead: GlobalLead) {
  return lead.products.map((product) => ({
    description: `${product} licences`,
    // The users band is a range, not a count; the quantity is for the quotation to settle,
    // so the line is written without a "1 ×" in front of it.
    quantity: 1,
    omitQuantity: true,
    brands: [] as string[],
    note: `Users: ${lead.users}`,
    needsReview: false,
  }));
}
