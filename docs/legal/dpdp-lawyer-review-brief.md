# DPDP review brief for a lawyer

Prepared 26 December 2026 for a lawyer who will read the TechZoid website's privacy position before the main duties of the Digital Personal Data Protection Act and Rules begin (about May 2027; confirm the exact date against the Gazette). This is a brief, not legal advice.

## What to read
- `/privacy`, `/cookie-policy`, `/terms` on https://techzoidtechnologies.com
- The enquiry, quotation and international checkout forms; the account area (Profile, Delete your account)

## What the site does, in one paragraph
Collects enquiry and order details (name, business email, phone, organisation, GSTIN, billing address), account details, server logs, and chat-assistant conversations (sent to Anthropic). Overseas card payments go to a Stripe-hosted page. Google Analytics and Google advertising measurement and a Meta pixel run only after a visitor accepts, in India, the EEA, the UK and Switzerland; Meta everywhere. Retention periods are published on the privacy page.

## Questions to settle
1. Is a notice-and-consent flow needed at each form (enquiry, quotation, checkout), separate from the privacy page, and what should it say?
2. Is "legitimate use" correctly relied on for performing a contract, tax records and security logging as the policy describes?
3. Rights handling: 30-day response promise, identity verification, who answers, how requests are logged. Is a grievance-officer email enough?
4. Erasure vs statutory retention (books of account, GST records): is keeping invoices and orders after account deletion, with the person's sign-in removed, correct? Should enquiries be erased on request inside their 3-year period?
5. Transfers outside India: Stripe, Meta, Google, Anthropic, and publishers' provisioning systems. Anything to disclose or restrict?
6. Children: the policy says the site is not for under-18s. Is more needed (age gate, verifiable parental consent) given business use?
7. Breach process: who notifies the Board and affected people, within what time, and is there a written plan?
8. Processor contracts: do the agreements with hosting, email, Stripe, Anthropic and other processors meet the Act's expectations?
9. Notice in other languages (the Rules allow the 22 scheduled languages): required for this audience?
10. Whether the Data Protection Officer or "contact person" wording in the policy meets the Rules, and whether the company is likely to be a significant data fiduciary.
11. The old 2011 SPDI Rules: still in force until commencement, or repealed? Sources differ.

## Open product decisions that depend on the answers
- India now asks before Google measurement; confirm that is the right default.
- Whether to add consent checkboxes or a short notice beside each form.
- Whether to automate retention deletion reporting (a retention route exists in code; confirm it runs on schedule).
