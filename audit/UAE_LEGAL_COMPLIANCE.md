# UAE legal localisation

Status: drafted and published on techzoid.ae. **Final legal approval is outstanding.** These texts have not been reviewed by UAE counsel and must not be described as approved.

## What changed
Before: techzoid.ae served the Indian Terms, Refund, Delivery and Cookie documents with the address swapped. They cited India's Consumer Protection Act 2019 and the Consumer Protection (E-Commerce) Rules 2020, and the governing-law sentence had been reduced to "the laws of UAE" with no emirate or courts.

Now: the UAE host serves its own texts (`src/lib/content/uae-legal.ts`) at `/terms`, `/privacy`, `/refund-policy` (refund and cancellation), `/delivery-policy` (shipping and delivery) and `/cookie-policy`. The Indian pages are unchanged on techzoidtechnologies.com.

## Decisions taken (from the owner's instruction)
- No Indian law, Indian tax or Indian statute is cited on the UAE site (tests enforce this).
- The 48-hour acknowledgement and one-month resolution of complaints stay as TechZoid's own commitment; the text says they are not a legal requirement.
- Governing law (proposed): UAE law as applied in the Emirate of Ajman. Courts (proposed): the competent courts of Ajman. Subject to UAE legal review.
- No UAE statute, decree or article is cited by number. Counsel can add citations once confirmed.
- The registered legal entity name, trade licence number and TRN are not written in the policy texts. The office block on each page is read from the site settings (the record the footer prints).
- The internal marker `LEGAL_ENTITY_NAME_TO_VERIFY` exists only in code; a test fails if it ever reaches a page.

## Cookie consent
techzoid.ae now starts with analytics and advertising measurement **denied for every visitor** (Google Consent Mode default, no region) until the visitor accepts; the banner text says so. The Meta pixel already waited for a yes. Not verified locally (analytics is off in development): check the page source of https://techzoid.ae/ for `gtag('consent','default', ... "denied")` after deploy.

## Outstanding items (owner / counsel)
1. Exact registered legal name of the UAE contracting entity; replace the trading name in the texts and remove `LEGAL_ENTITY_NAME_TO_VERIFY`.
2. UAE counsel to review every text, and to confirm the governing-law and courts wording, the liability limits and indemnity, the 14-day refund and 7-day damage-report periods, and the hardware return terms. These periods are drafting choices and not legal findings.
3. Confirm whether Indian head-office processing and hosting outside the UAE should be named more specifically in the Privacy Policy, and which UAE data protection authority wording to use.
4. Confirm VAT treatment and whether the TRN should be shown on quotations and invoices (the footer already shows a number from the settings; it was not changed).
5. Optional pages from the brief not yet written: Acceptable Use, Website Disclaimer, Accessibility Statement, Legal Notice, SLA, Customer Support Policy.
